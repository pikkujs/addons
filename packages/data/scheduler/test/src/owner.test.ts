import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cancelAppointment,
  createBooking,
  deleteAppointmentType,
  deleteAvailabilityException,
  deleteAvailabilityRule,
  getAvailability,
  listAllAppointmentTypes,
  listAppointmentTypes,
  listAppointments,
  listFreeSlots,
  saveAppointmentType,
  saveAvailabilityException,
  saveAvailabilityRule,
} from '@pikku/addon-scheduler'
import { SaveAppointmentTypeInput, SaveAvailabilityExceptionInput, SaveAvailabilityRuleInput } from '../../src/lib/owner.schemas.js'
import { CreateBookingInput, ListFreeSlotsInput } from '../../src/lib/booking.schemas.js'
import { call, createTestDb, refusal, seedBusiness, upcomingMonday } from './harness.js'

const ownerFunctions = [
  saveAppointmentType,
  listAllAppointmentTypes,
  deleteAppointmentType,
  getAvailability,
  saveAvailabilityRule,
  deleteAvailabilityRule,
  saveAvailabilityException,
  deleteAvailabilityException,
  listAppointments,
  cancelAppointment,
]

test('every owner function requires the scheduler:manage scope', () => {
  for (const fn of ownerFunctions) {
    assert.deepEqual((fn as unknown as { scopes?: string[] }).scopes, ['scheduler:manage'])
  }
})

test('the public functions require no scope', () => {
  for (const fn of [listAppointmentTypes, listFreeSlots, createBooking]) {
    assert.equal((fn as unknown as { scopes?: string[] }).scopes, undefined)
  }
})

test('types can be created, updated, deactivated and deleted', async () => {
  const kysely = createTestDb()
  const created = await call(saveAppointmentType, kysely, {
    name: 'Massage',
    durationMinutes: 45,
    priceMinor: 6500,
    currency: 'EUR',
  })
  assert.equal(created.active, true)
  assert.equal(created.minNoticeMinutes, 120)
  assert.equal(created.maxHorizonDays, 60)

  const updated = await call(saveAppointmentType, kysely, { id: created.id, name: 'Deep massage', durationMinutes: 60, priceMinor: 8000, currency: 'EUR', active: false, minNoticeMinutes: 0 })
  assert.equal(updated.name, 'Deep massage')
  assert.equal(updated.active, false)
  assert.equal(updated.minNoticeMinutes, 0)
  assert.equal((await call(listAppointmentTypes, kysely, {})).types.length, 0)
  assert.equal((await call(listAllAppointmentTypes, kysely, {})).types.length, 1)

  assert.equal(await refusal(call(saveAppointmentType, kysely, { id: 'missing', name: 'x', durationMinutes: 30, priceMinor: 0, currency: 'EUR' })), 'TYPE_NOT_FOUND')
  assert.deepEqual(await call(deleteAppointmentType, kysely, { id: created.id }), { deleted: true })
  assert.equal(await refusal(call(deleteAppointmentType, kysely, { id: created.id })), 'TYPE_NOT_FOUND')
})

test('a type with appointments cannot be deleted', async () => {
  const kysely = createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, timeZone: 'Europe/Berlin', customerName: 'Ada', customerEmail: 'ada@example.com' })
  assert.equal(await refusal(call(deleteAppointmentType, kysely, { id: 'consult' })), 'TYPE_IN_USE')
})

test('availability rules and exceptions drive the slots', async () => {
  const kysely = createTestDb()
  const type = await call(saveAppointmentType, kysely, { name: 'Tour', durationMinutes: 60, priceMinor: 0, currency: 'EUR', minNoticeMinutes: 0 })
  const monday = upcomingMonday()
  const search = () => call(listFreeSlots, kysely, { typeId: type.id, from: monday, to: monday, timeZone: 'Europe/Berlin' })
  assert.equal((await search()).slots.length, 0)

  const rule = await call(saveAvailabilityRule, kysely, { timeZone: 'Europe/Berlin', weekday: 1, startTime: '10:00', endTime: '12:00' })
  assert.equal((await search()).slots.length, 2)
  await call(saveAvailabilityRule, kysely, { id: rule.id, timeZone: 'Europe/Berlin', weekday: 1, startTime: '10:00', endTime: '13:00' })
  assert.equal((await search()).slots.length, 3)

  const closed = await call(saveAvailabilityException, kysely, { timeZone: 'Europe/Berlin', date: monday })
  assert.equal(closed.startTime, null)
  assert.equal((await search()).slots.length, 0)
  await call(saveAvailabilityException, kysely, { id: closed.id, timeZone: 'Europe/Berlin', date: monday, startTime: '15:00', endTime: '16:00' })
  assert.deepEqual((await search()).slots.map((slot) => slot.localStart.slice(11)), ['15:00'])

  const listed = await call(getAvailability, kysely, {})
  assert.equal(listed.rules.length, 1)
  assert.equal(listed.exceptions.length, 1)
  await call(deleteAvailabilityException, kysely, { id: closed.id })
  assert.equal((await search()).slots.length, 3)
  await call(deleteAvailabilityRule, kysely, { id: rule.id })
  assert.equal((await search()).slots.length, 0)
  assert.equal(await refusal(call(deleteAvailabilityRule, kysely, { id: rule.id })), 'AVAILABILITY_NOT_FOUND')
  assert.equal(await refusal(call(deleteAvailabilityException, kysely, { id: 'nope' })), 'AVAILABILITY_NOT_FOUND')
})

test('the owner lists and cancels appointments', async () => {
  const kysely = createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  const base = { typeId: 'consult', timeZone: 'Europe/Berlin', customerEmail: 'ada@example.com' }
  const first = await call(createBooking, kysely, { ...base, startsAt: slots[0]!.startsAt, customerName: 'Ada' })
  await call(createBooking, kysely, { ...base, startsAt: slots[1]!.startsAt, customerName: 'Grace' })

  const all = await call(listAppointments, kysely, {})
  assert.deepEqual(all.appointments.map((entry) => entry.customerName), ['Ada', 'Grace'])
  assert.equal((await call(cancelAppointment, kysely, { id: first.id })).status, 'cancelled')
  assert.deepEqual((await call(listAppointments, kysely, { status: 'booked' })).appointments.map((entry) => entry.customerName), ['Grace'])
  assert.equal((await call(listAppointments, kysely, { to: slots[0]!.startsAt })).appointments.length, 0)
  assert.equal(await refusal(call(cancelAppointment, kysely, { id: 'nope' })), 'BOOKING_NOT_FOUND')
})

test('inputs reject bad zones, dates, times and ranges', () => {
  const rule = { timeZone: 'Europe/Berlin', weekday: 1, startTime: '09:00', endTime: '12:00' }
  assert.ok(SaveAvailabilityRuleInput.safeParse(rule).success)
  assert.ok(!SaveAvailabilityRuleInput.safeParse({ ...rule, timeZone: 'Mars/Base' }).success)
  assert.ok(!SaveAvailabilityRuleInput.safeParse({ ...rule, weekday: 0 }).success)
  assert.ok(!SaveAvailabilityRuleInput.safeParse({ ...rule, startTime: '25:00' }).success)
  assert.ok(!SaveAvailabilityRuleInput.safeParse({ ...rule, startTime: '13:00' }).success)
  const exception = { timeZone: 'Europe/Berlin', date: '2026-12-24' }
  assert.ok(SaveAvailabilityExceptionInput.safeParse(exception).success)
  assert.ok(!SaveAvailabilityExceptionInput.safeParse({ ...exception, date: '2026-02-30' }).success)
  assert.ok(!SaveAvailabilityExceptionInput.safeParse({ ...exception, startTime: '09:00' }).success)
  const type = { name: 'x', durationMinutes: 30, priceMinor: 0, currency: 'EUR' }
  assert.ok(SaveAppointmentTypeInput.safeParse(type).success)
  assert.ok(!SaveAppointmentTypeInput.safeParse({ ...type, currency: 'eur' }).success)
  assert.ok(!SaveAppointmentTypeInput.safeParse({ ...type, priceMinor: -1 }).success)
  const search = { typeId: 't', from: '2026-06-01', to: '2026-06-30', timeZone: 'UTC' }
  assert.ok(ListFreeSlotsInput.safeParse(search).success)
  assert.ok(!ListFreeSlotsInput.safeParse({ ...search, to: '2026-05-31' }).success)
  assert.ok(!ListFreeSlotsInput.safeParse({ ...search, to: '2026-09-01' }).success)
  const booking = { typeId: 't', startsAt: '2026-06-08T07:00:00.000Z', timeZone: 'UTC', customerName: 'Ada', customerEmail: 'ada@example.com' }
  assert.ok(CreateBookingInput.safeParse(booking).success)
  assert.ok(!CreateBookingInput.safeParse({ ...booking, customerEmail: 'nope' }).success)
  assert.ok(!CreateBookingInput.safeParse({ ...booking, startsAt: 'tomorrow' }).success)
  assert.ok(!CreateBookingInput.safeParse({ ...booking, customerName: '   ' }).success)
})
