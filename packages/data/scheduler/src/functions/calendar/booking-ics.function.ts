import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { findByToken } from '../../lib/bookings.js'
import { ManageInput } from '../../lib/booking.schemas.js'
import { buildIcs } from '../../lib/ics.js'
import { IcsOutput } from '../../lib/schemas.js'

export const getBookingIcs = pikkuSessionlessFunc({
  description: 'The iCalendar file for one booking, by its manage token, for an "add to calendar" link or an email attachment',
  node: { displayName: 'Get Booking ICS', category: 'Calendar', type: 'action' },
  input: ManageInput,
  output: IcsOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken }) => {
    const booking = await findByToken(kysely, manageToken)
    return {
      filename: 'appointment.ics',
      contentType: 'text/calendar; charset=utf-8',
      content: buildIcs(booking.typeName, [
        {
          uid: `${booking.id}@scheduler.pikku`,
          start: Date.parse(booking.startsAt),
          end: Date.parse(booking.endsAt),
          stamp: Date.now(),
          summary: booking.typeName,
          status: booking.status === 'booked' ? 'CONFIRMED' : 'CANCELLED',
        },
      ]),
    }
  },
})
