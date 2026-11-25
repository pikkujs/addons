import { pikkuFunc } from '#pikku/addon/function'
import { ListAppointmentsInput, ListAppointmentsOutput } from '../../lib/owner.schemas.js'

export const listAppointments = pikkuFunc({
  description: 'List appointments with customer details, soonest first, optionally within a time range or by status',
  node: { displayName: 'List Appointments', category: 'Appointments', type: 'action' },
  input: ListAppointmentsInput,
  output: ListAppointmentsOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { from, to, status, limit }) => {
    let query = kysely
      .selectFrom('schedulerAppointment as a')
      .innerJoin('schedulerAppointmentType as t', 't.id', 'a.typeId')
      .select(['a.id', 'a.typeId', 't.name as typeName', 'a.startsAt', 'a.endsAt', 'a.timeZone', 'a.status', 'a.customerName', 'a.customerEmail', 'a.customerNotes'])
      .orderBy('a.startsAt')
      .limit(limit ?? 200)
    if (from) query = query.where('a.endsAt', '>', new Date(from).toISOString())
    if (to) query = query.where('a.startsAt', '<', new Date(to).toISOString())
    if (status) query = query.where('a.status', '=', status)
    return { appointments: await query.execute() }
  },
})
