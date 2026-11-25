import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import pg from 'pg'
import { CamelCasePlugin, Kysely, PostgresDialect } from 'kysely'
import type { SchedulerDatabase } from '@pikku/addon-scheduler/types'
import { createBooking, listFreeSlots, rescheduleBooking } from '@pikku/addon-scheduler'
import { call, createTestDb, schemaSql, seedBusiness, upcomingMonday } from './harness.js'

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

const race = async (kysely: Kysely<SchedulerDatabase>) => {
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })

  const sameSlot = await settle(
    Array.from({ length: 12 }, (_, index) =>
      call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, ...customer, customerName: `Visitor ${index}` })
    )
  )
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

test('concurrent bookings never double-book (SQLite)', async () => {
  await race(createTestDb())
})

const postgresUrl = process.env.SCHEDULER_TEST_POSTGRES_URL

test('concurrent bookings never double-book across real connections (Postgres)', { skip: !postgresUrl && 'set SCHEDULER_TEST_POSTGRES_URL to run' }, async () => {
  const pool = new pg.Pool({ connectionString: postgresUrl, max: 12 })
  after(() => pool.end())
  await pool.query('DROP SCHEMA IF EXISTS scheduler_test CASCADE; CREATE SCHEMA scheduler_test')
  const schema = schemaSql('postgres')
  const client = await pool.connect()
  await client.query('SET search_path TO scheduler_test')
  await client.query(schema)
  client.release()
  pool.on('connect', (connection) => connection.query('SET search_path TO scheduler_test'))
  const kysely = new Kysely<SchedulerDatabase>({ dialect: new PostgresDialect({ pool }), plugins: [new CamelCasePlugin()] })
  await race(kysely)
})
