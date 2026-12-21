import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeSlots, type SlotException, type SlotRule } from '../../src/lib/slots.js'
import { addDays, localDateTime, zonedInstant } from '../../src/lib/time.js'

const HOUR = 3_600_000
const hourType = { durationMinutes: 60, minNoticeMinutes: 0, maxHorizonDays: 365 }
const ago = Date.parse('2026-01-01T00:00:00Z')

const rule = (timeZone: string, weekday: number, startTime: string, endTime: string): SlotRule => ({ timeZone, weekday, startTime, endTime })

const day = (date: string, timeZone: string) => ({
  from: zonedInstant(date, '00:00', timeZone),
  to: zonedInstant(addDays(date, 1), '00:00', timeZone),
})

const startsOf = (slots: { start: number }[], timeZone: string) => slots.map((slot) => localDateTime(slot.start, timeZone))

test('a spring-forward window offers only the hours that exist', () => {
  // Berlin, Sunday 2026-03-29: 02:00 jumps to 03:00. A 01:00-05:00 window is three real hours.
  const slots = computeSlots({
    type: hourType,
    rules: [rule('Europe/Berlin', 7, '01:00', '05:00')],
    exceptions: [],
    busy: [],
    now: ago,
    ...day('2026-03-29', 'Europe/Berlin'),
  })
  assert.deepEqual(startsOf(slots, 'Europe/Berlin'), ['2026-03-29T01:00', '2026-03-29T03:00', '2026-03-29T04:00'])
})

test('a fall-back window offers the repeated hour twice', () => {
  // Berlin, Sunday 2026-10-25: 03:00 falls back to 02:00. A 01:00-05:00 window is five real hours.
  const slots = computeSlots({
    type: hourType,
    rules: [rule('Europe/Berlin', 7, '01:00', '05:00')],
    exceptions: [],
    busy: [],
    now: ago,
    ...day('2026-10-25', 'Europe/Berlin'),
  })
  assert.equal(slots.length, 5)
  assert.deepEqual(startsOf(slots, 'Europe/Berlin'), ['2026-10-25T01:00', '2026-10-25T02:00', '2026-10-25T02:00', '2026-10-25T03:00', '2026-10-25T04:00'])
})

test('New York spring forward', () => {
  const slots = computeSlots({
    type: hourType,
    rules: [rule('America/New_York', 7, '01:00', '04:00')],
    exceptions: [],
    busy: [],
    now: ago,
    ...day('2026-03-08', 'America/New_York'),
  })
  assert.deepEqual(startsOf(slots, 'America/New_York'), ['2026-03-08T01:00', '2026-03-08T03:00'])
})

test('days are read in the customer zone, not the business zone', () => {
  // Berlin Monday 09:00-12:00 is Monday 17:00-20:00 in Tokyo (summer). Tokyo's Monday sees them,
  // and a Tokyo Sunday search does not.
  const rules = [rule('Europe/Berlin', 1, '09:00', '12:00')]
  const monday = computeSlots({ type: hourType, rules, exceptions: [], busy: [], now: ago, ...day('2026-06-08', 'Asia/Tokyo') })
  assert.deepEqual(startsOf(monday, 'Asia/Tokyo'), ['2026-06-08T16:00', '2026-06-08T17:00', '2026-06-08T18:00'])
  const sunday = computeSlots({ type: hourType, rules, exceptions: [], busy: [], now: ago, ...day('2026-06-07', 'Asia/Tokyo') })
  assert.deepEqual(sunday, [])
})

test('a Berlin early-morning slot belongs to the previous day in Los Angeles', () => {
  const rules = [rule('Europe/Berlin', 1, '02:00', '04:00')]
  const slots = computeSlots({ type: hourType, rules, exceptions: [], busy: [], now: ago, ...day('2026-06-08', 'America/Los_Angeles') })
  assert.deepEqual(slots, [])
  const previous = computeSlots({ type: hourType, rules, exceptions: [], busy: [], now: ago, ...day('2026-06-07', 'America/Los_Angeles') })
  assert.deepEqual(startsOf(previous, 'America/Los_Angeles'), ['2026-06-07T17:00', '2026-06-07T18:00'])
})

test('an exception closes a day, or replaces its windows', () => {
  const rules = [rule('Europe/Berlin', 1, '09:00', '12:00')]
  const closed: SlotException[] = [{ timeZone: 'Europe/Berlin', date: '2026-06-08', startTime: null, endTime: null }]
  assert.deepEqual(computeSlots({ type: hourType, rules, exceptions: closed, busy: [], now: ago, ...day('2026-06-08', 'Europe/Berlin') }), [])
  const short: SlotException[] = [{ timeZone: 'Europe/Berlin', date: '2026-06-08', startTime: '10:00', endTime: '11:00' }]
  const slots = computeSlots({ type: hourType, rules, exceptions: short, busy: [], now: ago, ...day('2026-06-08', 'Europe/Berlin') })
  assert.deepEqual(startsOf(slots, 'Europe/Berlin'), ['2026-06-08T10:00'])
  const other = computeSlots({ type: hourType, rules, exceptions: closed, busy: [], now: ago, ...day('2026-06-15', 'Europe/Berlin') })
  assert.equal(other.length, 3)
})

test('a booked appointment removes every slot it overlaps', () => {
  const rules = [rule('Europe/Berlin', 1, '09:00', '12:00')]
  const busy = [{ start: zonedInstant('2026-06-08', '09:30', 'Europe/Berlin'), end: zonedInstant('2026-06-08', '10:30', 'Europe/Berlin') }]
  const slots = computeSlots({ type: hourType, rules, exceptions: [], busy, now: ago, ...day('2026-06-08', 'Europe/Berlin') })
  assert.deepEqual(startsOf(slots, 'Europe/Berlin'), ['2026-06-08T11:00'])
})

test('minimum notice and the horizon trim the ends', () => {
  const rules = [rule('Europe/Berlin', 1, '09:00', '12:00')]
  const nine = zonedInstant('2026-06-08', '09:00', 'Europe/Berlin')
  const type = { durationMinutes: 60, minNoticeMinutes: 90, maxHorizonDays: 365 }
  const soon = computeSlots({ type, rules, exceptions: [], busy: [], now: nine - HOUR, ...day('2026-06-08', 'Europe/Berlin') })
  assert.deepEqual(startsOf(soon, 'Europe/Berlin'), ['2026-06-08T10:00', '2026-06-08T11:00'])
  const far = computeSlots({
    type: { durationMinutes: 60, minNoticeMinutes: 0, maxHorizonDays: 7 },
    rules,
    exceptions: [],
    busy: [],
    now: nine - 14 * 24 * HOUR,
    ...day('2026-06-08', 'Europe/Berlin'),
  })
  assert.deepEqual(far, [])
})

test('overlapping windows do not repeat a start', () => {
  const rules = [rule('Europe/Berlin', 1, '09:00', '11:00'), rule('Europe/Berlin', 1, '10:00', '12:00')]
  const slots = computeSlots({ type: hourType, rules, exceptions: [], busy: [], now: ago, ...day('2026-06-08', 'Europe/Berlin') })
  assert.deepEqual(startsOf(slots, 'Europe/Berlin'), ['2026-06-08T09:00', '2026-06-08T10:00', '2026-06-08T11:00'])
})

test('a range reaching centuries ahead only walks the days up to the horizon', () => {
  const now = Date.parse('2026-06-01T00:00:00Z')
  const started = performance.now()
  const slots = computeSlots({
    type: { durationMinutes: 60, minNoticeMinutes: 0, maxHorizonDays: 7 },
    rules: [rule('Europe/Berlin', 1, '09:00', '12:00')],
    exceptions: [],
    busy: [],
    now,
    from: Date.parse('1000-01-01T00:00:00Z'),
    to: Date.parse('2526-01-01T00:00:00Z'),
  })
  assert.equal(slots.length, 3)
  assert.ok(performance.now() - started < 200)
  assert.deepEqual(computeSlots({ type: hourType, rules: [], exceptions: [], busy: [], now, from: Number.NaN, to: Number.NaN }), [])
})

test('the busy sweep agrees with a pairwise check, unsorted and overlapping intervals included', () => {
  const base = zonedInstant('2026-06-08', '00:00', 'UTC')
  const query = { type: hourType, rules: [rule('UTC', 1, '00:00', '23:59')], exceptions: [], now: ago, ...day('2026-06-08', 'UTC') }
  const open = computeSlots({ ...query, busy: [] })
  let seed = 7
  const random = (limit: number) => (seed = (seed * 48271) % 2147483647) % limit
  for (let round = 0; round < 500; round++) {
    const busy = Array.from({ length: random(6) }, () => {
      const start = base + random(24 * 60) * 60_000
      return { start, end: start + (1 + random(round % 2 ? 600 : 90)) * 60_000 }
    })
    const expected = open.filter((slot) => !busy.some((other) => other.start < slot.end && other.end > slot.start))
    assert.deepEqual(computeSlots({ ...query, busy }), expected)
  }
})

test('the longest search over a full calendar stays fast', () => {
  const now = Date.parse('2026-06-01T00:00:00Z')
  const type = { durationMinutes: 5, minNoticeMinutes: 0, maxHorizonDays: 730 }
  const rules = [1, 2, 3, 4, 5, 6, 7].map((weekday) => rule('UTC', weekday, '00:00', '23:55'))
  const busy = Array.from({ length: 8000 }, (_, index) => ({ start: now + index * 10 * 60_000, end: now + (index * 10 + 5) * 60_000 }))
  const started = performance.now()
  const slots = computeSlots({ type, rules, exceptions: [], busy, now, from: now, to: now + 62 * 24 * HOUR })
  const elapsed = performance.now() - started
  console.log(`# ${slots.length} free slots among ${busy.length} bookings over 62 days in ${elapsed.toFixed(0)} ms`)
  assert.ok(slots.length > 0)
  assert.ok(elapsed < 1000)
})
