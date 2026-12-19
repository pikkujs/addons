import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { assertSlotFree, findByToken, loadAvailability, lockCalendar } from '../../lib/bookings.js'
import { RescheduleBookingInput } from '../../lib/booking.schemas.js'
import { refuse } from '../../lib/errors.js'
import { requireInstant } from '../../lib/input.js'
import { BookingOutput } from '../../lib/schemas.js'
import { toIso } from '../../lib/time.js'

export const rescheduleBooking = pikkuSessionlessFunc({
  description:
    "Move a booking to another free slot of the same type, by its manage token. Refused once the appointment has started or is closer than the type's minimum notice. The new time is checked like a new booking, and the old time is freed in the same transaction",
  node: { displayName: 'Reschedule Booking', category: 'Booking', type: 'action' },
  input: RescheduleBookingInput,
  output: BookingOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken, startsAt }) => {
    const start = requireInstant(startsAt, 'startsAt')
    const availability = await loadAvailability(kysely)
    return await kysely.transaction().execute(async (trx) => {
      await lockCalendar(trx)
      const now = Date.now()
      const booking = await findByToken(trx, manageToken)
      if (booking.status === 'cancelled') throw refuse('BOOKING_CANCELLED')
      const current = Date.parse(booking.startsAt)
      if (current <= now) throw refuse('BOOKING_PAST')
      const type = await trx
        .selectFrom('schedulerAppointmentType')
        .selectAll()
        .where('id', '=', booking.typeId)
        .where('active', '=', 1)
        .executeTakeFirst()
      if (!type) throw refuse('TYPE_NOT_FOUND')
      if (current - now < type.minNoticeMinutes * 60_000) throw refuse('TOO_LATE_TO_RESCHEDULE')
      await assertSlotFree(trx, availability, type, start, now, booking.id)
      const moved = {
        startsAt: toIso(start),
        endsAt: toIso(start + type.durationMinutes * 60_000),
      }
      const updated = await trx
        .updateTable('schedulerAppointment')
        .set((eb) => ({ ...moved, updatedAt: toIso(now), revision: eb('revision', '+', 1) }))
        .where('id', '=', booking.id)
        .where('status', '=', 'booked')
        .executeTakeFirst()
      if (!updated.numUpdatedRows) throw refuse('BOOKING_CANCELLED')
      return { ...booking, ...moved }
    })
  },
})
