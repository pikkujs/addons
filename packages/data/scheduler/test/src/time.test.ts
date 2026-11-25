import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidDate, isValidTimeZone, localDate, localDateTime, zoneOffsetMinutes, zonedInstant } from '../../src/lib/time.js'

const iso = (instant: number) => new Date(instant).toISOString()

test('zone offsets follow daylight saving time', () => {
  assert.equal(zoneOffsetMinutes(Date.parse('2026-01-15T12:00:00Z'), 'Europe/Berlin'), 60)
  assert.equal(zoneOffsetMinutes(Date.parse('2026-07-15T12:00:00Z'), 'Europe/Berlin'), 120)
  assert.equal(zoneOffsetMinutes(Date.parse('2026-07-15T12:00:00Z'), 'America/New_York'), -240)
  assert.equal(zoneOffsetMinutes(Date.parse('2026-07-15T12:00:00Z'), 'Asia/Kolkata'), 330)
})

test('a wall-clock time becomes the right instant either side of a clock change', () => {
  assert.equal(iso(zonedInstant('2026-03-28', '09:00', 'Europe/Berlin')), '2026-03-28T08:00:00.000Z')
  assert.equal(iso(zonedInstant('2026-03-30', '09:00', 'Europe/Berlin')), '2026-03-30T07:00:00.000Z')
  assert.equal(iso(zonedInstant('2026-03-08', '09:00', 'America/New_York')), '2026-03-08T13:00:00.000Z')
  assert.equal(iso(zonedInstant('2026-03-07', '09:00', 'America/New_York')), '2026-03-07T14:00:00.000Z')
})

test('a time skipped by the clock moving forward lands after the gap', () => {
  assert.equal(iso(zonedInstant('2026-03-29', '02:30', 'Europe/Berlin')), '2026-03-29T01:30:00.000Z')
  assert.equal(localDateTime(zonedInstant('2026-03-29', '02:30', 'Europe/Berlin'), 'Europe/Berlin'), '2026-03-29T03:30')
})

test('a time repeated by the clock moving back is the first occurrence', () => {
  assert.equal(iso(zonedInstant('2026-10-25', '02:30', 'Europe/Berlin')), '2026-10-25T00:30:00.000Z')
  assert.equal(iso(zonedInstant('2026-11-01', '01:30', 'America/New_York')), '2026-11-01T05:30:00.000Z')
})

test('a zone with a half-hour offset and a date-line zone round-trip', () => {
  assert.equal(iso(zonedInstant('2026-06-01', '09:00', 'Asia/Kolkata')), '2026-06-01T03:30:00.000Z')
  assert.equal(iso(zonedInstant('2026-06-01', '09:00', 'Pacific/Auckland')), '2026-05-31T21:00:00.000Z')
  assert.equal(localDate(Date.parse('2026-05-31T21:00:00Z'), 'Pacific/Auckland'), '2026-06-01')
})

test('validators', () => {
  assert.ok(isValidTimeZone('Europe/Berlin'))
  assert.ok(!isValidTimeZone('Mars/Olympus'))
  assert.ok(isValidDate('2028-02-29'))
  assert.ok(!isValidDate('2026-02-29'))
  assert.ok(!isValidDate('2026-13-01'))
})
