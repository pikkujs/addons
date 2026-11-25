import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cancelAppointment,
  cancelBooking,
  createBooking,
  getBooking,
  getBookingIcs,
  listAppointmentTypes,
  listFreeSlots,
  rescheduleBooking,
} from '@pikku/addon-scheduler'
import { addType, call, createTestDb, insertBooking, openTestDb, refusal, seedBusiness, upcomingMonday } from './harness.js'

const customer = { customerName: 'Ada Lovelace', customerEmail: 'ada@example.com', timeZone: 'Europe/Berlin' }

const slotsOf = async (kysely: Awaited<ReturnType<typeof createTestDb>>, date: string, timeZone = 'Europe/Berlin') =>
  (await call(listFreeSlots, kysely, { typeId: 'consult', from: date, to: date, timeZone })).slots

test('only active types are listed', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const now = new Date().toISOString()
  await kysely
    .insertInto('schedulerAppointmentType')
    .values({ id: 'hidden', name: 'Hidden', description: null, durationMinutes: 30, priceMinor: 0, currency: 'EUR', minNoticeMinutes: 0, maxHorizonDays: 30, active: 0, createdAt: now, updatedAt: now })
    .execute()
  const { types } = await call(listAppointmentTypes, kysely, {})
  assert.deepEqual(types.map((type) => type.id), ['consult'])
  assert.equal(types[0]!.priceMinor, 8000)
  assert.equal(await refusal(call(listFreeSlots, kysely, { typeId: 'hidden', from: upcomingMonday(), to: upcomingMonday(), timeZone: 'UTC' })), 'TYPE_NOT_FOUND')
})

test('free slots follow the weekly rules in the customer zone', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const berlin = await slotsOf(kysely, monday)
  assert.deepEqual(
    berlin.map((slot) => slot.localStart.slice(11)),
    ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00']
  )
  const london = await slotsOf(kysely, monday, 'Europe/London')
  assert.deepEqual(london.map((slot) => slot.startsAt), berlin.map((slot) => slot.startsAt))
  assert.equal(london[0]!.localStart.slice(11), '08:00')
})

test('a booking removes its slot and returns a manage token that is stored hashed', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const [first] = await slotsOf(kysely, monday)
  const booked = await call(createBooking, kysely, { typeId: 'consult', startsAt: first!.startsAt, ...customer })
  assert.equal(booked.startsAt, first!.startsAt)
  assert.equal(booked.endsAt, new Date(Date.parse(first!.startsAt) + 3_600_000).toISOString())

  const row = await kysely.selectFrom('schedulerAppointment').selectAll().executeTakeFirstOrThrow()
  assert.notEqual(row.manageTokenHash, booked.manageToken)
  assert.equal(row.manageTokenHash.length, 64)
  assert.ok(!JSON.stringify(row).includes(booked.manageToken))

  const after = await slotsOf(kysely, monday)
  assert.ok(!after.some((slot) => slot.startsAt === first!.startsAt))
  assert.equal(after.length, 6)

  const read = await call(getBooking, kysely, { manageToken: booked.manageToken })
  assert.equal(read.customerEmail, 'ada@example.com')
  assert.equal(read.typeName, 'Consultation')
})

test('a taken, off-grid, closed or invalid time is refused', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const [first] = await slotsOf(kysely, monday)
  await call(createBooking, kysely, { typeId: 'consult', startsAt: first!.startsAt, ...customer })

  assert.equal(await refusal(call(createBooking, kysely, { typeId: 'consult', startsAt: first!.startsAt, ...customer })), 'SLOT_UNAVAILABLE')
  const offGrid = new Date(Date.parse(first!.startsAt) + 30 * 60_000).toISOString()
  assert.equal(await refusal(call(createBooking, kysely, { typeId: 'consult', startsAt: offGrid, ...customer })), 'SLOT_UNAVAILABLE')
  const night = new Date(Date.parse(first!.startsAt) - 8 * 3_600_000).toISOString()
  assert.equal(await refusal(call(createBooking, kysely, { typeId: 'consult', startsAt: night, ...customer })), 'SLOT_UNAVAILABLE')
  const past = new Date(Date.now() - 86_400_000).toISOString()
  assert.equal(await refusal(call(createBooking, kysely, { typeId: 'consult', startsAt: past, ...customer })), 'SLOT_UNAVAILABLE')
  assert.equal(await refusal(call(createBooking, kysely, { typeId: 'nope', startsAt: first!.startsAt, ...customer })), 'TYPE_NOT_FOUND')
})

test('a booking of one type blocks the overlapping times of another', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  await addType(kysely, 'short', 30)
  const monday = upcomingMonday()
  const [first] = await slotsOf(kysely, monday)
  await call(createBooking, kysely, { typeId: 'consult', startsAt: first!.startsAt, ...customer })
  const halfPast = new Date(Date.parse(first!.startsAt) + 30 * 60_000).toISOString()
  assert.equal(await refusal(call(createBooking, kysely, { typeId: 'short', startsAt: halfPast, ...customer })), 'SLOT_UNAVAILABLE')
  const quick = await call(listFreeSlots, kysely, { typeId: 'short', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  assert.ok(!quick.slots.some((slot) => slot.startsAt === first!.startsAt || slot.startsAt === halfPast))
})

test('cancelling frees the slot and cancelling again changes nothing', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const [first] = await slotsOf(kysely, monday)
  const booked = await call(createBooking, kysely, { typeId: 'consult', startsAt: first!.startsAt, ...customer })
  const cancelled = await call(cancelBooking, kysely, { manageToken: booked.manageToken })
  assert.equal(cancelled.status, 'cancelled')
  assert.equal((await call(cancelBooking, kysely, { manageToken: booked.manageToken })).status, 'cancelled')
  assert.ok((await slotsOf(kysely, monday)).some((slot) => slot.startsAt === first!.startsAt))
  const again = await call(createBooking, kysely, { typeId: 'consult', startsAt: first!.startsAt, ...customer, customerName: 'Grace' })
  assert.equal(again.startsAt, first!.startsAt)
})

test('rescheduling moves the booking, may land on its own current time, and refuses taken times', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const slots = await slotsOf(kysely, monday)
  const a = await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, ...customer })
  const b = await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[1]!.startsAt, ...customer })

  assert.equal(await refusal(call(rescheduleBooking, kysely, { manageToken: a.manageToken, startsAt: slots[1]!.startsAt })), 'SLOT_UNAVAILABLE')
  const moved = await call(rescheduleBooking, kysely, { manageToken: a.manageToken, startsAt: slots[3]!.startsAt })
  assert.equal(moved.startsAt, slots[3]!.startsAt)
  assert.ok((await slotsOf(kysely, monday)).some((slot) => slot.startsAt === slots[0]!.startsAt))
  assert.equal((await call(getBooking, kysely, { manageToken: b.manageToken })).startsAt, slots[1]!.startsAt)

  // A booking is never in its own way: moving it onto its current time is accepted.
  const same = await call(rescheduleBooking, kysely, { manageToken: b.manageToken, startsAt: b.startsAt })
  assert.equal(same.startsAt, b.startsAt)

  await call(cancelBooking, kysely, { manageToken: b.manageToken })
  assert.equal(await refusal(call(rescheduleBooking, kysely, { manageToken: b.manageToken, startsAt: slots[4]!.startsAt })), 'BOOKING_CANCELLED')
})

test('an unknown token is refused the same way for every operation', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const manageToken = 'x'.repeat(43)
  assert.equal(await refusal(call(getBooking, kysely, { manageToken })), 'BOOKING_NOT_FOUND')
  assert.equal(await refusal(call(cancelBooking, kysely, { manageToken })), 'BOOKING_NOT_FOUND')
  assert.equal(await refusal(call(rescheduleBooking, kysely, { manageToken, startsAt: new Date().toISOString() })), 'BOOKING_NOT_FOUND')
  assert.equal(await refusal(call(getBookingIcs, kysely, { manageToken })), 'BOOKING_NOT_FOUND')
})

test('a customer cannot cancel or move an appointment that has started', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const [free] = await slotsOf(kysely, monday)
  const past = await insertBooking(kysely, 'consult', Date.now() - 60_000)
  assert.equal(await refusal(call(cancelBooking, kysely, { manageToken: past.manageToken })), 'BOOKING_PAST')
  assert.equal(await refusal(call(rescheduleBooking, kysely, { manageToken: past.manageToken, startsAt: free!.startsAt })), 'BOOKING_PAST')
  assert.equal((await call(getBooking, kysely, { manageToken: past.manageToken })).status, 'booked')
  assert.equal((await call(cancelAppointment, kysely, { id: past.id })).status, 'cancelled', 'the owner still may')
  assert.equal((await call(cancelBooking, kysely, { manageToken: past.manageToken })).status, 'cancelled')
})

test("inside the type's minimum notice a booking can be cancelled but not moved", async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const [free] = await slotsOf(kysely, monday)
  const soon = await insertBooking(kysely, 'consult', Date.now() + 60 * 60_000)
  assert.equal(await refusal(call(rescheduleBooking, kysely, { manageToken: soon.manageToken, startsAt: free!.startsAt })), 'TOO_LATE_TO_RESCHEDULE')
  assert.equal((await call(cancelBooking, kysely, { manageToken: soon.manageToken })).status, 'cancelled')

  const later = await insertBooking(kysely, 'consult', Date.now() + 3 * 60 * 60_000)
  assert.equal((await call(rescheduleBooking, kysely, { manageToken: later.manageToken, startsAt: free!.startsAt })).startsAt, free!.startsAt)
})

test('a reschedule never moves a booking cancelled after it was read', async () => {
  let armed = false
  // Cancels the row on the same connection right after the reschedule reads it.
  const kysely = await openTestDb((sqlite) => ({
    transformQuery: ({ node }) => node,
    transformResult: async ({ result }) => {
      const row = result.rows[0]
      if (armed && row && 'customerEmail' in row && 'typeName' in row) {
        armed = false
        sqlite.prepare("update scheduler_appointment set status = 'cancelled' where id = ?").run(row.id)
      }
      return result
    },
  }))
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const slots = await slotsOf(kysely, monday)
  const booked = await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, ...customer })
  armed = true
  assert.equal(await refusal(call(rescheduleBooking, kysely, { manageToken: booked.manageToken, startsAt: slots[1]!.startsAt })), 'BOOKING_CANCELLED')
  assert.equal(armed, false, 'the cancel ran between the read and the update')
  assert.equal((await call(getBooking, kysely, { manageToken: booked.manageToken })).startsAt, slots[0]!.startsAt)
})
