import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { cancelById, findByToken, lockCalendar } from '../../lib/bookings.js'
import { ManageInput } from '../../lib/booking.schemas.js'
import { refuse } from '../../lib/errors.js'
import { BookingOutput } from '../../lib/schemas.js'

export const cancelBooking = pikkuSessionlessFunc({
  description:
    'Cancel a booking by its manage token, freeing the time. Refused once the appointment has started. Cancelling a cancelled booking changes nothing',
  node: { displayName: 'Cancel Booking', category: 'Booking', type: 'action' },
  input: ManageInput,
  output: BookingOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken }) =>
    await kysely.transaction().execute(async (trx) => {
      await lockCalendar(trx)
      const booking = await findByToken(trx, manageToken)
      if (booking.status === 'cancelled') return booking
      if (Date.parse(booking.startsAt) <= Date.now()) throw refuse('BOOKING_PAST')
      return await cancelById(trx, booking.id)
    }),
})
