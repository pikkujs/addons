import { pikkuFunc } from '#pikku/addon/function'
import { AppointmentTypeInUseError, AppointmentTypeNotFoundError } from '../../lib/scheduler-errors.js'
import { DeletedOutput, IdInput } from '../../lib/owner.schemas.js'

export const deleteAppointmentType = pikkuFunc({
  description: 'Delete an appointment type that has never been booked. One with appointments is refused: set it inactive instead',
  node: { displayName: 'Delete Appointment Type', category: 'Types', type: 'action' },
  input: IdInput,
  output: DeletedOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { id }) => {
    const used = await kysely.selectFrom('schedulerAppointment').select('id').where('typeId', '=', id).limit(1).executeTakeFirst()
    if (used) throw new AppointmentTypeInUseError()
    const deleted = await kysely.deleteFrom('schedulerAppointmentType').where('id', '=', id).executeTakeFirst()
    if (!deleted.numDeletedRows) throw new AppointmentTypeNotFoundError()
    return { deleted: true }
  },
})
