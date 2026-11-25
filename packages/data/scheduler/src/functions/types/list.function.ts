import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { EmptyInput, ListAppointmentTypesOutput } from '../../lib/schemas.js'

export const listAppointmentTypes = pikkuSessionlessFunc({
  description: 'List the active appointment types a customer can book, with duration and price',
  node: { displayName: 'List Appointment Types', category: 'Booking', type: 'action' },
  input: EmptyInput,
  output: ListAppointmentTypesOutput,
  tags: ['addon'],
  func: async ({ kysely }) => {
    const rows = await kysely
      .selectFrom('schedulerAppointmentType')
      .select(['id', 'name', 'description', 'durationMinutes', 'priceMinor', 'currency'])
      .where('active', '=', 1)
      .orderBy('name')
      .execute()
    return { types: rows }
  },
})
