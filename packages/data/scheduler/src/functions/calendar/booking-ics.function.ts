import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { hashManageToken } from '../../lib/bookings.js'
import { ManageInput } from '../../lib/booking.schemas.js'
import { refuse } from '../../lib/errors.js'
import { buildIcs } from '../../lib/ics.js'
import { IcsOutput } from '../../lib/schemas.js'

export const getBookingIcs = pikkuSessionlessFunc({
  description: 'The iCalendar file for one booking, by its manage token, for an "add to calendar" link or an email attachment',
  node: { displayName: 'Get Booking ICS', category: 'Calendar', type: 'action' },
  input: ManageInput,
  output: IcsOutput,
  tags: ['addon'],
  func: async ({ kysely }, { manageToken }) => {
    const booking = await kysely
      .selectFrom('schedulerAppointment as a')
      .innerJoin('schedulerAppointmentType as t', 't.id', 'a.typeId')
      .select(['a.id', 't.name as typeName', 'a.startsAt', 'a.endsAt', 'a.status', 'a.updatedAt', 'a.revision'])
      .where('a.manageTokenHash', '=', hashManageToken(manageToken))
      .executeTakeFirst()
    if (!booking) throw refuse('BOOKING_NOT_FOUND')
    return {
      filename: 'appointment.ics',
      contentType: 'text/calendar; charset=utf-8',
      content: buildIcs(booking.typeName, [
        {
          uid: `${booking.id}@scheduler.pikku`,
          start: Date.parse(booking.startsAt),
          end: Date.parse(booking.endsAt),
          updatedAt: Date.parse(booking.updatedAt),
          revision: booking.revision,
          summary: booking.typeName,
          status: booking.status === 'booked' ? 'CONFIRMED' : 'CANCELLED',
        },
      ]),
    }
  },
})
