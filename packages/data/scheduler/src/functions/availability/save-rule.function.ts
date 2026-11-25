import { pikkuFunc } from '#pikku/addon/function'
import { requireOpeningWindow, requireTimeZone } from '../../lib/input.js'
import { refuse } from '../../lib/errors.js'
import { AvailabilityRuleOutput, SaveAvailabilityRuleInput } from '../../lib/owner.schemas.js'

export const saveAvailabilityRule = pikkuFunc({
  description: 'Create or update a weekly opening window: a weekday and a start and end time in a business time zone',
  node: { displayName: 'Save Availability Rule', category: 'Availability', type: 'action' },
  input: SaveAvailabilityRuleInput,
  output: AvailabilityRuleOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, { id, ...fields }) => {
    requireTimeZone(fields.timeZone)
    requireOpeningWindow(fields.startTime, fields.endTime)
    if (id) {
      const updated = await kysely.updateTable('schedulerAvailabilityRule').set(fields).where('id', '=', id).executeTakeFirst()
      if (!updated.numUpdatedRows) throw refuse('AVAILABILITY_NOT_FOUND')
      return { id, ...fields }
    }
    const created = crypto.randomUUID()
    await kysely.insertInto('schedulerAvailabilityRule').values({ id: created, ...fields, createdAt: new Date().toISOString() }).execute()
    return { id: created, ...fields }
  },
})
