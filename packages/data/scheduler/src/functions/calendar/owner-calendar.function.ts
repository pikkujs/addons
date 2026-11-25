import { pikkuFunc } from '#pikku/addon/function'
import { buildIcs } from '../../lib/ics.js'
import { EmptyInput, IcsOutput } from '../../lib/schemas.js'

export const getOwnerCalendar = pikkuFunc({
  description: 'The iCalendar feed of every upcoming booked appointment, with the customer and notes, for the owner',
  node: { displayName: 'Get Owner Calendar', category: 'Calendar', type: 'action' },
  input: EmptyInput,
  output: IcsOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }) => {
    const now = new Date().toISOString()
    const rows = await kysely
      .selectFrom('schedulerAppointment as a')
      .innerJoin('schedulerAppointmentType as t', 't.id', 'a.typeId')
      .select(['a.id', 't.name as typeName', 'a.startsAt', 'a.endsAt', 'a.updatedAt', 'a.revision', 'a.customerName', 'a.customerEmail', 'a.customerNotes'])
      .where('a.status', '=', 'booked')
      .where('a.endsAt', '>', now)
      .orderBy('a.startsAt')
      .execute()
    return {
      filename: 'appointments.ics',
      contentType: 'text/calendar; charset=utf-8',
      content: buildIcs(
        'Appointments',
        rows.map((row) => ({
          uid: `${row.id}@scheduler.pikku`,
          start: Date.parse(row.startsAt),
          end: Date.parse(row.endsAt),
          updatedAt: Date.parse(row.updatedAt),
          revision: row.revision,
          summary: `${row.typeName}: ${row.customerName}`,
          description: [row.customerEmail, row.customerNotes].filter(Boolean).join('\n'),
          status: 'CONFIRMED' as const,
        }))
      ),
    }
  },
})
