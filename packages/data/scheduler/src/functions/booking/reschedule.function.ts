import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { assertSlotFree, findByToken, lockCalendar } from '../../lib/bookings.js'
import { RescheduleBookingInput } from '../../lib/booking.schemas.js'
import { AppointmentCancelledError, AppointmentTypeNotFoundError } from '../../lib/scheduler-errors.js'
import { BookingOutput } from '../../lib/schemas.js'
import { toIso } from '../../lib/time.js'

export const rescheduleBooking = pikkuSessionlessFunc({
  description:
    'Move a booking to another free slot of the same type, by its manage token. The new time is checked like a new booking, and the old time is freed in the same transaction',
  node: { displayName: 'Reschedule Booking', category: 'Booking', type: 'action' },
  input: RescheduleBookingInput,
  output: BookingOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken, startsAt }) => {
    const start = Date.parse(startsAt)
    const now = Date.now()
    return await kysely.transaction().execute(async (trx) => {
      await lockCalendar(trx)
      const booking = await findByToken(trx, manageToken)
      if (booking.status === 'cancelled') throw new AppointmentCancelledError()
      const type = await trx
        .selectFrom('schedulerAppointmentType')
        .selectAll()
        .where('id', '=', booking.typeId)
        .where('active', '=', 1)
        .executeTakeFirst()
      if (!type) throw new AppointmentTypeNotFoundError()
      await assertSlotFree(trx, type, start, now, booking.id)
      const moved = {
        startsAt: toIso(start),
        endsAt: toIso(start + type.durationMinutes * 60_000),
      }
      await trx
        .updateTable('schedulerAppointment')
        .set({ ...moved, updatedAt: toIso(now) })
        .where('id', '=', booking.id)
        .execute()
      return { ...booking, ...moved }
    })
  },
})
