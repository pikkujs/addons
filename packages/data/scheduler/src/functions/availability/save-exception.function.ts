import { pikkuFunc } from '#pikku/addon/function'
import { requireDate, requireOpeningWindow, requireTimeZone } from '../../lib/input.js'
import { refuse } from '../../lib/errors.js'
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
    requireTimeZone(fields.timeZone)
    requireDate(fields.date, 'date')
    if (startTime !== undefined && endTime !== undefined) requireOpeningWindow(startTime, endTime)
    else if (startTime !== undefined || endTime !== undefined) {
      throw refuse('INVALID_INPUT', 'give both startTime and endTime, or neither to close the day')
    }
    const row = { ...fields, startTime: startTime ?? null, endTime: endTime ?? null }
    if (id) {
      const updated = await kysely.updateTable('schedulerAvailabilityException').set(row).where('id', '=', id).executeTakeFirst()
      if (!updated.numUpdatedRows) throw refuse('AVAILABILITY_NOT_FOUND')
      return { id, ...row }
    }
    const created = crypto.randomUUID()
    await kysely.insertInto('schedulerAvailabilityException').values({ id: created, ...row, createdAt: new Date().toISOString() }).execute()
    return { id: created, ...row }
  },
})
