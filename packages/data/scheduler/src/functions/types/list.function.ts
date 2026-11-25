import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { EmptyInput, AppointmentTypeOutput } from '../../lib/schemas.js'

export const ListAppointmentTypesOutput = z.object({ types: z.array(AppointmentTypeOutput) })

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
