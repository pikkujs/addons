import { pikkuFunc } from '#pikku/addon/function'
import { cancelById } from '../../lib/bookings.js'
import { IdInput } from '../../lib/owner.schemas.js'
import { BookingOutput } from '../../lib/schemas.js'

export const cancelAppointment = pikkuFunc({
  description: 'Cancel any appointment by id, freeing the time. Cancelling a cancelled appointment changes nothing',
  node: { displayName: 'Cancel Appointment', category: 'Appointments', type: 'action' },
  input: IdInput,
  output: BookingOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { id }) => await cancelById(kysely, id),
})
