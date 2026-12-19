import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pg from 'pg'
import { CamelCasePlugin, Kysely, PostgresDialect } from 'kysely'
import type { SchedulerDatabase } from '@pikku/addon-scheduler/types'
import { cancelBooking, createBooking, getBooking, listFreeSlots, rescheduleBooking } from '@pikku/addon-scheduler'
import { applySchema, call, createTestDb, seedBusiness, upcomingMonday } from './harness.js'

const CONNECTIONS = 12
const customer = { timeZone: 'Europe/Berlin', customerEmail: 'ada@example.com' }

const settle = async (promises: Promise<unknown>[]) => {
  const results = await Promise.allSettled(promises)
  return {
    won: results.filter((result) => result.status === 'fulfilled').length,
    lost: results
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map((result) => String(result.reason.message).split(':')[0]),
  }
}

const seeded = async (kysely: Kysely<SchedulerDatabase>) => {
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  return slots
}

const sameSlotRace = (kysely: Kysely<SchedulerDatabase>, startsAt: string) =>
  settle(
    Array.from({ length: CONNECTIONS }, (_, index) =>
      call(createBooking, kysely, { typeId: 'consult', startsAt, ...customer, customerName: `Visitor ${index}` })
    )
  )

const race = async (kysely: Kysely<SchedulerDatabase>) => {
  const slots = await seeded(kysely)

  const sameSlot = await sameSlotRace(kysely, slots[0]!.startsAt)
  assert.equal(sameSlot.won, 1, 'exactly one of twelve concurrent bookings of one slot wins')
  assert.deepEqual([...new Set(sameSlot.lost)], ['SLOT_UNAVAILABLE'])

  const mixed = await settle(
    slots.slice(1, 4).flatMap((slot) =>
      Array.from({ length: 4 }, (_, index) =>
        call(createBooking, kysely, { typeId: 'consult', startsAt: slot.startsAt, ...customer, customerName: `Visitor ${index}` })
      )
    )
  )
  assert.equal(mixed.won, 3, 'one winner per slot across three slots')

  const rows = await kysely.selectFrom('schedulerAppointment').select(['startsAt', 'endsAt']).where('status', '=', 'booked').orderBy('startsAt').execute()
  assert.equal(rows.length, 4)
  for (let index = 1; index < rows.length; index++) {
    assert.ok(rows[index - 1]!.endsAt <= rows[index]!.startsAt, 'no two booked appointments overlap')
  }

  const free = slots[5]!
  const first = await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[4]!.startsAt, ...customer, customerName: 'Mover' })
  const moves = await settle([
    call(rescheduleBooking, kysely, { manageToken: first.manageToken, startsAt: free.startsAt }),
    call(createBooking, kysely, { typeId: 'consult', startsAt: free.startsAt, ...customer, customerName: 'Rival' }),
  ])
  assert.equal(moves.won, 1, 'a reschedule and a new booking racing for one slot: one wins')
}

const cancelRace = async (kysely: Kysely<SchedulerDatabase>) => {
  const slots = await seeded(kysely)
  for (let round = 0; round < 20; round++) {
    const booked = await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, ...customer, customerName: 'Ada' })
    const { manageToken } = booked
    const move = () => call(rescheduleBooking, kysely, { manageToken, startsAt: slots[1]!.startsAt })
    const cancel = () => call(cancelBooking, kysely, { manageToken })
    const [first, second] = round % 2 ? [move, cancel] : [cancel, move]
    const { lost } = await settle([first(), second()])
    assert.ok(lost.every((code) => code === 'BOOKING_CANCELLED'), `only the reschedule may lose, got ${lost}`)
    assert.equal((await call(getBooking, kysely, { manageToken })).status, 'cancelled', 'a cancel is never undone')
    const live = await kysely.selectFrom('schedulerAppointment').select('id').where('status', '=', 'booked').execute()
    assert.equal(live.length, 0)
  }
}

// SQLite runs every transaction on one connection, one after another, so this
// passes with or without the calendar lock. It checks the booking rules under
// concurrent calls; the Postgres tests below are the ones that test the lock.
test('concurrent calls on one SQLite connection (does not test the lock)', async () => {
  await race(await createTestDb())
})

describe('Postgres, one connection per concurrent request', () => {
  let container: StartedPostgreSqlContainer
  const pools: pg.Pool[] = []

  before(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
  })

  after(async () => {
    await Promise.all(pools.map((pool) => pool.end()))
    await container?.stop()
  })

  /** A fresh database. `onConnect` runs first on every pooled connection. */
  const openDatabase = async (name: string, onConnect?: string) => {
    const admin = new pg.Client({ connectionString: container.getConnectionUri() })
    await admin.connect()
    await admin.query(`CREATE DATABASE ${name}`)
    await admin.end()
    const url = new URL(container.getConnectionUri())
    url.pathname = `/${name}`
    const setup = new pg.Pool({ connectionString: url.href, max: 1 })
    await applySchema(new Kysely({ dialect: new PostgresDialect({ pool: setup }) }))
    await setup.end()
    const pool = new pg.Pool({ connectionString: url.href, max: CONNECTIONS })
    if (onConnect) pool.on('connect', (client) => void client.query(onConnect))
    pools.push(pool)
    return new Kysely<SchedulerDatabase>({ dialect: new PostgresDialect({ pool }), plugins: [new CamelCasePlugin()] })
  }

  test('concurrent bookings never double-book', async () => {
    await race(await openDatabase('bookings'))
  })

  test('a reschedule racing a cancel never revives the booking', async () => {
    await cancelRace(await openDatabase('cancels'))
  })

  // The control: a temporary table shadows the lock table, so every connection
  // locks a row of its own and nothing else changes. If this stops
  // double-booking, the tests above no longer prove the lock does anything.
  test('with the lock disabled the same race double-books', async () => {
    const kysely = await openDatabase(
      'unlocked',
      'CREATE TEMPORARY TABLE scheduler_calendar_lock (id text PRIMARY KEY, version integer NOT NULL)'
    )
    const slots = await seeded(kysely)
    const winners: number[] = []
    for (const slot of slots.slice(0, 5)) winners.push((await sameSlotRace(kysely, slot.startsAt)).won)
    console.log(`# winners per slot with the lock disabled: ${winners.join(', ')}`)
    assert.ok(Math.max(...winners) > 1)
  })
})
