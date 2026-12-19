import { refuse } from './errors.js'
import { daysBetween, isValidDate, isValidTime, isValidTimeZone } from './time.js'

/*
 * The checks a function body makes on its input. The runtime validates input
 * against the JSON Schema generated from the zod schema, which carries shapes,
 * patterns, lengths and enums only: rules that need code are enforced here.
 */

export const MAX_RANGE_DAYS = 62

export const requireTimeZone = (timeZone: string): void => {
  if (!isValidTimeZone(timeZone)) throw refuse('INVALID_INPUT', 'timeZone is not an IANA time zone, e.g. Europe/Berlin')
}

export const requireDate = (date: string, field: string): void => {
  if (!isValidDate(date)) throw refuse('INVALID_INPUT', `${field} is not a calendar date as YYYY-MM-DD`)
}

export const requireInstant = (value: string, field: string): number => {
  const instant = Date.parse(value)
  if (Number.isNaN(instant)) throw refuse('INVALID_INPUT', `${field} is not a UTC instant`)
  return instant
}

export const requireDayRange = (from: string, to: string): void => {
  requireDate(from, 'from')
  requireDate(to, 'to')
  if (from > to) throw refuse('INVALID_INPUT', 'to must not be before from')
  if (daysBetween(from, to) >= MAX_RANGE_DAYS) {
    throw refuse('INVALID_INPUT', `the range may span at most ${MAX_RANGE_DAYS} days`)
  }
}

export const requireOpeningWindow = (startTime: string, endTime: string): void => {
  if (!isValidTime(startTime) || !isValidTime(endTime)) throw refuse('INVALID_INPUT', 'times are HH:MM')
  if (startTime >= endTime) throw refuse('INVALID_INPUT', 'endTime must be after startTime')
}
