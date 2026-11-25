import { pikkuFunc } from '#pikku/addon/function'
import { IdInput } from '../../lib/audience.schemas.js'
import { refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'
import { markUnsubscribed } from '../../lib/subscribers.js'

export const unsubscribeSubscriber = pikkuFunc({
  description: 'Unsubscribe someone on their behalf',
  node: { displayName: 'Unsubscribe Subscriber', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: IdInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    if (!(await markUnsubscribed(kysely, data.id))) throw refuse('NOT_FOUND')
    return { ok: true }
  },
})
