import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { cancelById, findByToken } from '../../lib/bookings.js'
import { ManageInput } from '../../lib/booking.schemas.js'
import { BookingOutput } from '../../lib/schemas.js'

export const cancelBooking = pikkuSessionlessFunc({
  description: 'Cancel a booking by its manage token, freeing the time. Cancelling a cancelled booking changes nothing',
  node: { displayName: 'Cancel Booking', category: 'Booking', type: 'action' },
  input: ManageInput,
  output: BookingOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken }) => {
    const booking = await findByToken(kysely, manageToken)
    return await cancelById(kysely, booking.id)
  },
})
