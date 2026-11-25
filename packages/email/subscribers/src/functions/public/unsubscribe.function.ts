import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { refuse } from '../../lib/errors.js'
import { UnsubscribeInput } from '../../lib/public.schemas.js'
import { Ok } from '../../lib/schemas.js'
import { markUnsubscribed } from '../../lib/subscribers.js'

export const unsubscribe = pikkuSessionlessFunc({
  description: 'Unsubscribe from every broadcast with the signed token of an unsubscribe link',
  node: { displayName: 'Unsubscribe', category: 'Signup', type: 'action' },
  expose: true,
  auth: false,
  input: UnsubscribeInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely, subscribersLinks }, data) => {
    const id = await subscribersLinks.verify(kysely, data.token)
    if (!id || !(await markUnsubscribed(kysely, id))) throw refuse('INVALID_LINK')
    return { ok: true }
  },
})
