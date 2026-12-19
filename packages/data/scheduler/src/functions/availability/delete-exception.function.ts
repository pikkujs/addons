import { pikkuFunc } from '#pikku/addon/function'
import { refuse } from '../../lib/errors.js'
import { DeletedOutput, IdInput } from '../../lib/owner.schemas.js'

export const deleteAvailabilityException = pikkuFunc({
  description: 'Delete a date exception, so the weekly rules apply to that day again',
  node: { displayName: 'Delete Availability Exception', category: 'Availability', type: 'action' },
  input: IdInput,
  output: DeletedOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { id }) => {
    const deleted = await kysely.deleteFrom('schedulerAvailabilityException').where('id', '=', id).executeTakeFirst()
    if (!deleted.numDeletedRows) throw refuse('AVAILABILITY_NOT_FOUND')
    return { deleted: true }
  },
})
