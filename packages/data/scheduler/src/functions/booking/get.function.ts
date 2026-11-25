import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { findByToken } from '../../lib/bookings.js'
import { BookingOutput } from '../../lib/schemas.js'
import { ManageInput } from '../../lib/booking.schemas.js'

export const getBooking = pikkuSessionlessFunc({
  description: 'Read a booking by its manage token',
  node: { displayName: 'Get Booking', category: 'Booking', type: 'action' },
  input: ManageInput,
  output: BookingOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken }) => await findByToken(kysely, manageToken),
})
