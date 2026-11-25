import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { assertSlotFree, hashManageToken, lockCalendar, newManageToken } from '../../lib/bookings.js'
import { CreateBookingInput, CreateBookingOutput } from '../../lib/booking.schemas.js'
import { AppointmentTypeNotFoundError } from '../../lib/scheduler-errors.js'
import { toIso } from '../../lib/time.js'

/**
 * Check and insert happen in one transaction behind the calendar lock, so of any
 * number of concurrent requests for overlapping times exactly one succeeds and
 * the rest are refused with SLOT_UNAVAILABLE.
 */
export const createBooking = pikkuSessionlessFunc({
  description:
    'Book a free slot. Returns a secret manage token, shown once, that lets the customer read, move or cancel the booking',
  node: { displayName: 'Create Booking', category: 'Booking', type: 'action' },
  input: CreateBookingInput,
  output: CreateBookingOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const start = Date.parse(data.startsAt)
    const manageToken = newManageToken()
    const id = crypto.randomUUID()
    const now = Date.now()

    return await kysely.transaction().execute(async (trx) => {
      await lockCalendar(trx)
      const type = await trx
        .selectFrom('schedulerAppointmentType')
        .selectAll()
        .where('id', '=', data.typeId)
        .where('active', '=', 1)
        .executeTakeFirst()
      if (!type) throw new AppointmentTypeNotFoundError()
      await assertSlotFree(trx, type, start, now)
      const startsAt = toIso(start)
      const endsAt = toIso(start + type.durationMinutes * 60_000)
      await trx
        .insertInto('schedulerAppointment')
        .values({
          id,
          typeId: type.id,
          startsAt,
          endsAt,
          timeZone: data.timeZone,
          status: 'booked',
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          customerNotes: data.customerNotes ?? null,
          manageTokenHash: hashManageToken(manageToken),
          createdAt: toIso(now),
          updatedAt: toIso(now),
          cancelledAt: null,
        })
        .execute()
      return { id, manageToken, typeId: type.id, typeName: type.name, startsAt, endsAt, timeZone: data.timeZone }
    })
  },
})
