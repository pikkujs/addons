import { z } from 'zod'
import { Instant, LocalDate, ManageToken, TimeZone } from './schemas.js'

export const ListFreeSlotsInput = z
  .object({
    typeId: z.string(),
    from: LocalDate.describe('First day to search, in the given time zone'),
    to: LocalDate.describe('Last day to search, inclusive, at most 62 days after `from`'),
    timeZone: TimeZone.describe("The customer's IANA time zone; the days are read in it"),
  })
  .refine((input) => input.from <= input.to, { message: '`to` must not be before `from`', path: ['to'] })
  .refine((input) => Date.parse(input.to) - Date.parse(input.from) <= 61 * 86_400_000, {
    message: 'The range may span at most 62 days',
    path: ['to'],
  })

export const ListFreeSlotsOutput = z.object({
  typeId: z.string(),
  timeZone: z.string(),
  slots: z.array(
    z.object({
      startsAt: z.string().describe('UTC instant, pass it to createBooking unchanged'),
      endsAt: z.string(),
      localStart: z.string().describe('Wall-clock start in the requested time zone, YYYY-MM-DDTHH:mm'),
    })
  ),
})

export const CreateBookingInput = z.object({
  typeId: z.string(),
  startsAt: Instant.describe('A `startsAt` returned by listFreeSlots'),
  timeZone: TimeZone.describe("The customer's IANA time zone"),
  customerName: z.string().regex(/\S/, 'Required').max(200),
  customerEmail: z.email().max(254),
  customerNotes: z.string().max(2000).optional(),
})

export const CreateBookingOutput = z.object({
  id: z.string(),
  manageToken: z.string().describe('Shown once. Anyone holding it can see, move and cancel the booking: send it only to the customer'),
  typeId: z.string(),
  typeName: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  timeZone: z.string(),
})

export const ManageInput = z.object({ manageToken: ManageToken })

export const RescheduleBookingInput = z.object({
  manageToken: ManageToken,
  startsAt: Instant.describe('A `startsAt` returned by listFreeSlots'),
})
