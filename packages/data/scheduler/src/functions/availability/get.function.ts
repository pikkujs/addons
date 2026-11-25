import { z } from 'zod'
import { pikkuFunc } from '#pikku/addon/function'
import { EmptyInput } from '../../lib/schemas.js'
import { GetAvailabilityOutput } from '../../lib/owner.schemas.js'

export const getAvailability = pikkuFunc({
  description: 'The weekly availability rules and the date exceptions, in the business time zone they were saved with',
  node: { displayName: 'Get Availability', category: 'Availability', type: 'action' },
  input: EmptyInput,
  output: GetAvailabilityOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }) => {
    const [rules, exceptions] = await Promise.all([
      kysely
        .selectFrom('schedulerAvailabilityRule')
        .select(['id', 'timeZone', 'weekday', 'startTime', 'endTime'])
        .orderBy('weekday')
        .orderBy('startTime')
        .execute(),
      kysely
        .selectFrom('schedulerAvailabilityException')
        .select(['id', 'timeZone', 'date', 'startTime', 'endTime'])
        .orderBy('date')
        .orderBy('startTime')
        .execute(),
    ])
    return { rules, exceptions }
  },
})
