import { pikkuFunc } from '#pikku/addon/function'
import { refuse } from '../../lib/errors.js'
import { DeletedOutput, IdInput } from '../../lib/owner.schemas.js'

export const deleteAvailabilityRule = pikkuFunc({
  description: 'Delete a weekly opening window',
  node: { displayName: 'Delete Availability Rule', category: 'Availability', type: 'action' },
  input: IdInput,
  output: DeletedOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { id }) => {
    const deleted = await kysely.deleteFrom('schedulerAvailabilityRule').where('id', '=', id).executeTakeFirst()
    if (!deleted.numDeletedRows) throw refuse('AVAILABILITY_NOT_FOUND')
    return { deleted: true }
  },
})
