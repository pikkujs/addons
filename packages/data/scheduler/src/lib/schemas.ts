import { z } from 'zod'
import { isValidDate, isValidTime, isValidTimeZone } from './time.js'

export const TimeZone = z.string().refine(isValidTimeZone, 'Not an IANA time zone, e.g. Europe/Berlin')
export const LocalDate = z.string().refine(isValidDate, 'A calendar date as YYYY-MM-DD')
export const LocalTime = z.string().refine(isValidTime, 'A 24-hour time as HH:MM')
export const Instant = z.iso.datetime().describe('A UTC instant, e.g. 2026-03-30T09:00:00.000Z')
export const ManageToken = z.string().min(20).max(200).describe('The secret returned when the booking was made')

export const AppointmentTypeOutput = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  durationMinutes: z.number(),
  priceMinor: z.number().describe("Price in the currency's minor unit"),
  currency: z.string(),
})

export const OwnerAppointmentTypeOutput = AppointmentTypeOutput.extend({
  minNoticeMinutes: z.number(),
  maxHorizonDays: z.number(),
  active: z.boolean(),
})

export const BookingOutput = z.object({
  id: z.string(),
  typeId: z.string(),
  typeName: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  timeZone: z.string(),
  status: z.enum(['booked', 'cancelled']),
  customerName: z.string(),
  customerEmail: z.string(),
  customerNotes: z.string().nullable(),
})

export const IcsOutput = z.object({
  filename: z.string(),
  contentType: z.string(),
  content: z.string().describe('The iCalendar text'),
})

export const EmptyInput = z.object({})
