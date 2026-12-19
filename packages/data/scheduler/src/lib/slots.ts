import { addDays, daysBetween, isoWeekday, localDate, zonedInstant } from './time.js'

const MINUTE = 60_000
const DAY = 86_400_000

export interface SlotRule {
  timeZone: string
  weekday: number
  startTime: string
  endTime: string
}

export interface SlotException {
  timeZone: string
  date: string
  startTime: string | null
  endTime: string | null
}

export interface SlotType {
  durationMinutes: number
  minNoticeMinutes: number
  maxHorizonDays: number
}

export interface Slot {
  start: number
  end: number
}

export interface SlotQuery {
  type: SlotType
  rules: SlotRule[]
  exceptions: SlotException[]
  /** Existing booked appointments, as instants. */
  busy: Slot[]
  now: number
  /** First instant a slot may start at, inclusive. */
  from: number
  /** Instant slots must start before, exclusive. */
  to: number
}

/**
 * Opening windows of every local date the range touches, as instants. A date
 * with an exception row ignores the weekly rules of that exception's time zone:
 * its windows are the exception rows that carry times, and none means closed.
 */
const windows = (rules: SlotRule[], exceptions: SlotException[], from: number, to: number): Slot[] => {
  const zones = new Set([...rules, ...exceptions].map((entry) => entry.timeZone))
  const found: Slot[] = []
  for (const timeZone of zones) {
    const first = localDate(from, timeZone)
    const last = localDate(to - 1, timeZone)
    for (let offset = 0; offset <= daysBetween(first, last); offset++) {
      const date = addDays(first, offset)
      const overrides = exceptions.filter((entry) => entry.timeZone === timeZone && entry.date === date)
      const day =
        overrides.length > 0
          ? overrides.filter((entry) => entry.startTime && entry.endTime)
          : rules.filter((entry) => entry.timeZone === timeZone && entry.weekday === isoWeekday(date))
      for (const entry of day) {
        const start = zonedInstant(date, entry.startTime!, timeZone)
        const end = zonedInstant(date, entry.endTime!, timeZone)
        if (end > start) found.push({ start, end })
      }
    }
  }
  return found
}

/** The candidates that no busy interval overlaps, in one pass over both. Candidates are sorted and equally long. */
const clearOf = (candidates: Slot[], busy: Slot[]): Slot[] => {
  const sorted = [...busy].sort((a, b) => a.start - b.start)
  let next = 0
  let busyUntil = -Infinity
  return candidates.filter((slot) => {
    // Every interval starting before this slot ends overlaps it if one of them ends after it starts.
    while (next < sorted.length && sorted[next]!.start < slot.end) {
      busyUntil = Math.max(busyUntil, sorted[next]!.end)
      next++
    }
    return busyUntil <= slot.start
  })
}

/**
 * Every start the type could be booked at inside `[from, to)`: stepped by the
 * type's duration through each opening window, at least the minimum notice from
 * now, within the horizon, and clear of every busy interval. Sorted, no repeats.
 * Stepping happens on the UTC timeline, so a window crossing a clock change
 * offers only times that exist. Only the days between now and the horizon are
 * walked, however wide the range asked for.
 */
export const computeSlots = (query: SlotQuery): Slot[] => {
  const { type, busy, now, from, to } = query
  const walkFrom = Math.max(from, now)
  const walkTo = Math.min(to, now + (type.maxHorizonDays + 1) * DAY)
  if (!(walkFrom < walkTo)) return []
  const duration = type.durationMinutes * MINUTE
  const earliest = Math.max(from, now + type.minNoticeMinutes * MINUTE)
  const latest = Math.min(to - 1, now + type.maxHorizonDays * DAY)
  const starts = new Set<number>()
  for (const window of windows(query.rules, query.exceptions, walkFrom, walkTo)) {
    for (let start = window.start; start + duration <= window.end; start += duration) {
      if (start >= earliest && start <= latest) starts.add(start)
    }
  }
  const candidates = [...starts].sort((a, b) => a - b).map((start) => ({ start, end: start + duration }))
  return clearOf(candidates, busy)
}
