const MINUTE = 60_000
const DAY = 86_400_000

const formatters = new Map<string, Intl.DateTimeFormat>()

const formatterFor = (timeZone: string): Intl.DateTimeFormat => {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

export const isValidTimeZone = (timeZone: string): boolean => {
  try {
    formatterFor(timeZone)
    return true
  } catch {
    return false
  }
}

/** Minutes the zone is ahead of UTC at this instant, negative west of Greenwich. */
export const zoneOffsetMinutes = (instant: number, timeZone: string): number => {
  const seconds = Math.floor(instant / 1000) * 1000
  const parts: Record<string, number> = {}
  for (const part of formatterFor(timeZone).formatToParts(new Date(seconds))) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value)
  }
  const wallAsUtc = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour!, parts.minute!, parts.second!)
  return Math.round((wallAsUtc - seconds) / MINUTE)
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/

export const isValidDate = (date: string): boolean => {
  const match = DATE.exec(date)
  if (!match) return false
  const [, year, month, day] = match.map(Number)
  const parsed = new Date(Date.UTC(year!, month! - 1, day!))
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month! - 1 && parsed.getUTCDate() === day
}

export const isValidTime = (time: string): boolean => TIME.test(time)

const dateMs = (date: string): number => {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year!, month! - 1, day!)
}

export const addDays = (date: string, days: number): string => new Date(dateMs(date) + days * DAY).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string): number => Math.round((dateMs(to) - dateMs(from)) / DAY)

/** ISO weekday of a calendar date: 1 = Monday to 7 = Sunday. */
export const isoWeekday = (date: string): number => new Date(dateMs(date)).getUTCDay() || 7

/** The calendar date an instant falls on in the zone. */
export const localDate = (instant: number, timeZone: string): string =>
  new Date(instant + zoneOffsetMinutes(instant, timeZone) * MINUTE).toISOString().slice(0, 10)

/** The wall-clock time `YYYY-MM-DDTHH:mm` an instant shows in the zone. */
export const localDateTime = (instant: number, timeZone: string): string =>
  new Date(instant + zoneOffsetMinutes(instant, timeZone) * MINUTE).toISOString().slice(0, 16)

/**
 * The instant a wall-clock reading shows in the zone. A reading that happens
 * twice (clocks going back) resolves to the earlier one. A reading that never
 * happens (clocks going forward) resolves to the instant the same elapsed time
 * after the last real reading, so 02:30 in a skipped 02:00-03:00 hour is 03:30.
 */
export const zonedInstant = (date: string, time: string, timeZone: string): number => {
  const [hour, minute] = time.split(':').map(Number)
  const wall = dateMs(date) + (hour! * 60 + minute!) * MINUTE
  const before = zoneOffsetMinutes(wall - DAY, timeZone)
  const after = zoneOffsetMinutes(wall + DAY, timeZone)
  const candidates = [before, after]
    .map((offset) => wall - offset * MINUTE)
    .filter((instant, index, all) => all.indexOf(instant) === index)
    .filter((instant) => zoneOffsetMinutes(instant, timeZone) * MINUTE === wall - instant)
  if (candidates.length > 0) return Math.min(...candidates)
  return wall - before * MINUTE
}

export const toIso = (instant: number): string => new Date(instant).toISOString()
