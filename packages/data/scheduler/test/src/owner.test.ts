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
import { call, createTestDb, invoke, refusal, seedBusiness, upcomingMonday, validateInput } from './harness.js'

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
  const kysely = await createTestDb()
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
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, timeZone: 'Europe/Berlin', customerName: 'Ada', customerEmail: 'ada@example.com' })
  assert.equal(await refusal(call(deleteAppointmentType, kysely, { id: 'consult' })), 'TYPE_IN_USE')
})

test('availability rules and exceptions drive the slots', async () => {
  const kysely = await createTestDb()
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
  const kysely = await createTestDb()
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

test('the generated JSON Schema refuses malformed input', () => {
  const rule = { timeZone: 'Europe/Berlin', weekday: 1, startTime: '09:00', endTime: '12:00' }
  const exception = { timeZone: 'Europe/Berlin', date: '2026-12-24' }
  const type = { name: 'x', durationMinutes: 30, priceMinor: 0, currency: 'EUR' }
  const search = { typeId: 't', from: '2026-06-01', to: '2026-06-30', timeZone: 'UTC' }
  const booking = { typeId: 't', startsAt: '2026-06-08T07:00:00.000Z', timeZone: 'UTC', customerName: 'Ada', customerEmail: 'ada@example.com' }
  const valid: [string, object][] = [
    ['saveAvailabilityRule', rule],
    ['saveAvailabilityException', exception],
    ['saveAppointmentType', type],
    ['listFreeSlots', search],
    ['createBooking', booking],
  ]
  for (const [name, data] of valid) assert.doesNotThrow(() => validateInput(name, data), name)
  const invalid: [string, object][] = [
    ['saveAvailabilityRule', { ...rule, weekday: 0 }],
    ['saveAvailabilityRule', { ...rule, startTime: '25:00' }],
    ['saveAvailabilityRule', { ...rule, timeZone: '' }],
    ['saveAvailabilityException', { ...exception, date: '24.12.2026' }],
    ['saveAppointmentType', { ...type, currency: 'eur' }],
    ['saveAppointmentType', { ...type, priceMinor: -1 }],
    ['saveAppointmentType', { ...type, name: '   ' }],
    ['listFreeSlots', { ...search, from: 'garbage' }],
    ['listFreeSlots', { ...search, timeZone: 'x'.repeat(65) }],
    ['createBooking', { ...booking, customerEmail: 'nope' }],
    ['createBooking', { ...booking, startsAt: 'tomorrow' }],
    ['createBooking', { ...booking, customerName: '   ' }],
    ['createBooking', { ...booking, customerNotes: 'x'.repeat(2001) }],
    ['getBooking', { manageToken: 'short' }],
    ['listAppointments', { status: 'lost' }],
    ['listAppointments', { limit: 501 }],
  ]
  for (const [name, data] of invalid) assert.throws(() => validateInput(name, data), `${name} ${JSON.stringify(data)}`)
})

test('the bodies refuse what the schema cannot express', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const search = { typeId: 'consult', from: '2026-06-01', to: '2026-06-30', timeZone: 'UTC' }
  const slots = (data: object) => refusal(invoke('listFreeSlots', listFreeSlots, kysely, { ...search, ...data }))
  assert.equal(await slots({ timeZone: 'Mars/Base' }), 'INVALID_INPUT')
  assert.equal(await slots({ from: '2026-02-30' }), 'INVALID_INPUT')
  assert.equal(await slots({ to: '2026-05-31' }), 'INVALID_INPUT')
  assert.equal(await slots({ to: '2026-08-02' }), 'INVALID_INPUT')
  assert.equal(await slots({ to: '2026-08-01' }), 'accepted')

  const started = performance.now()
  assert.equal(await slots({ to: '2526-01-01' }), 'INVALID_INPUT')
  assert.ok(performance.now() - started < 200, 'a five hundred year range is refused without walking it')
  await assert.rejects(invoke('listFreeSlots', listFreeSlots, kysely, { ...search, from: 'garbage' }))
  await assert.rejects(call(listFreeSlots, kysely, { ...search, from: 'garbage' }), /INVALID_INPUT/)

  const rule = { timeZone: 'Europe/Berlin', weekday: 1, startTime: '09:00', endTime: '12:00' }
  const saveRule = (data: object) => refusal(invoke('saveAvailabilityRule', saveAvailabilityRule, kysely, { ...rule, ...data }))
  const rulesBefore = (await call(getAvailability, kysely, {})).rules.length
  assert.equal(await saveRule({ timeZone: 'Mars/Base' }), 'INVALID_INPUT')
  assert.equal(await saveRule({ startTime: '13:00' }), 'INVALID_INPUT')
  assert.equal(await saveRule({ startTime: '12:00' }), 'INVALID_INPUT')
  assert.equal((await call(getAvailability, kysely, {})).rules.length, rulesBefore)

  const saveException = (data: object) =>
    refusal(invoke('saveAvailabilityException', saveAvailabilityException, kysely, { timeZone: 'Europe/Berlin', date: '2026-12-24', ...data }))
  assert.equal(await saveException({ timeZone: 'Mars/Base' }), 'INVALID_INPUT')
  assert.equal(await saveException({ date: '2026-02-30' }), 'INVALID_INPUT')
  assert.equal(await saveException({ startTime: '09:00' }), 'INVALID_INPUT')
  assert.equal(await saveException({ endTime: '09:00' }), 'INVALID_INPUT')
  assert.equal(await saveException({ startTime: '10:00', endTime: '09:00' }), 'INVALID_INPUT')
  assert.equal((await call(getAvailability, kysely, {})).exceptions.length, 0)

  const monday = upcomingMonday()
  assert.equal((await call(listFreeSlots, kysely, { ...search, from: monday, to: monday })).slots.length, 7)
  const booking = { typeId: 'consult', startsAt: new Date().toISOString(), timeZone: 'Mars/Base', customerName: 'Ada', customerEmail: 'ada@example.com' }
  assert.equal(await refusal(invoke('createBooking', createBooking, kysely, booking)), 'INVALID_INPUT')
})
