import { pikkuFunc } from '#pikku/addon/function'
import { AvailabilityNotFoundError } from '../../lib/scheduler-errors.js'
import { AvailabilityExceptionOutput, SaveAvailabilityExceptionInput } from '../../lib/owner.schemas.js'

export const saveAvailabilityException = pikkuFunc({
  description:
    'Create or update a date exception. On that local day the weekly rules of the time zone are ignored: with times it is the only opening window, without times the day is closed',
  node: { displayName: 'Save Availability Exception', category: 'Availability', type: 'action' },
  input: SaveAvailabilityExceptionInput,
  output: AvailabilityExceptionOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { id, startTime, endTime, ...fields }) => {
    const row = { ...fields, startTime: startTime ?? null, endTime: endTime ?? null }
    if (id) {
      const updated = await kysely.updateTable('schedulerAvailabilityException').set(row).where('id', '=', id).executeTakeFirst()
      if (!updated.numUpdatedRows) throw new AvailabilityNotFoundError()
      return { id, ...row }
    }
    const created = crypto.randomUUID()
    await kysely.insertInto('schedulerAvailabilityException').values({ id: created, ...row, createdAt: new Date().toISOString() }).execute()
    return { id: created, ...row }
  },
})
