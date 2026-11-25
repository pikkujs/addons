import { z } from 'zod'
import { BookingOutput, LocalDate, LocalTime, OwnerAppointmentTypeOutput, TimeZone } from './schemas.js'

export const SaveAppointmentTypeInput = z.object({
  id: z.string().optional().describe('Omit to create a type, provide to update one'),
  name: z.string().regex(/\S/, 'Required').max(200),
  description: z.string().max(2000).nullish(),
  durationMinutes: z.number().int().min(5).max(1440),
  priceMinor: z.number().int().nonnegative().describe("Price in the currency's minor unit (500 = 5.00 EUR)"),
  currency: z.string().regex(/^[A-Z]{3}$/, 'A three-letter upper-case ISO 4217 code, e.g. EUR'),
  minNoticeMinutes: z.number().int().nonnegative().max(525_600).optional().describe('Defaults to 120'),
  maxHorizonDays: z.number().int().min(1).max(730).optional().describe('Defaults to 60'),
  active: z.boolean().optional().describe('Defaults to true'),
})

export const SaveAppointmentTypeOutput = OwnerAppointmentTypeOutput

export const ListAllAppointmentTypesOutput = z.object({ types: z.array(OwnerAppointmentTypeOutput) })

export const IdInput = z.object({ id: z.string() })

export const DeletedOutput = z.object({ deleted: z.boolean() })

const Window = {
  startTime: LocalTime.describe('Opening time, HH:MM, in `timeZone`'),
  endTime: LocalTime.describe('Closing time, HH:MM, in `timeZone`, after the opening time'),
}

export const SaveAvailabilityRuleInput = z
  .object({
    id: z.string().optional().describe('Omit to create a rule, provide to update one'),
    timeZone: TimeZone.describe('The business time zone the times are read in'),
    weekday: z.number().int().min(1).max(7).describe('1 = Monday to 7 = Sunday'),
    ...Window,
  })
  .refine((rule) => rule.startTime < rule.endTime, { message: 'endTime must be after startTime', path: ['endTime'] })

export const AvailabilityRuleOutput = z.object({
  id: z.string(),
  timeZone: z.string(),
  weekday: z.number(),
  startTime: z.string(),
  endTime: z.string(),
})

export const SaveAvailabilityExceptionInput = z
  .object({
    id: z.string().optional().describe('Omit to create an exception, provide to update one'),
    timeZone: TimeZone,
    date: LocalDate.describe('The local day this exception replaces the weekly rules for'),
    startTime: Window.startTime.optional().describe('Omit both times to close the whole day'),
    endTime: Window.endTime.optional(),
  })
  .refine((entry) => (entry.startTime === undefined) === (entry.endTime === undefined), {
    message: 'Give both startTime and endTime, or neither to close the day',
    path: ['endTime'],
  })
  .refine((entry) => entry.startTime === undefined || entry.endTime === undefined || entry.startTime < entry.endTime, {
    message: 'endTime must be after startTime',
    path: ['endTime'],
  })

export const AvailabilityExceptionOutput = z.object({
  id: z.string(),
  timeZone: z.string(),
  date: z.string(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
})

export const GetAvailabilityOutput = z.object({
  rules: z.array(AvailabilityRuleOutput),
  exceptions: z.array(AvailabilityExceptionOutput),
})

export const ListAppointmentsInput = z.object({
  from: z.iso.datetime().optional().describe('Only appointments ending after this instant'),
  to: z.iso.datetime().optional().describe('Only appointments starting before this instant'),
  status: z.enum(['booked', 'cancelled']).optional(),
  limit: z.number().int().min(1).max(500).optional().describe('Defaults to 200'),
})

export const ListAppointmentsOutput = z.object({ appointments: z.array(BookingOutput) })
