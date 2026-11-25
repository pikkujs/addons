import { pikkuFunc } from '#pikku/addon/function'
import { IdInput } from '../../lib/audience.schemas.js'
import { refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'

export const deleteSubscriber = pikkuFunc({
  description:
    'Erase a subscriber with their lists and tags. A suppression of the address stays, and so do send records, which hold no address',
  node: { displayName: 'Delete Subscriber', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: IdInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    await kysely.transaction().execute(async (trx) => {
      await trx.deleteFrom('subscribersListMember').where('subscriberId', '=', data.id).execute()
      await trx.deleteFrom('subscribersSubscriberTag').where('subscriberId', '=', data.id).execute()
      const deleted = await trx.deleteFrom('subscribersSubscriber').where('id', '=', data.id).executeTakeFirst()
      if (!deleted.numDeletedRows) throw refuse('NOT_FOUND')
    })
    return { ok: true }
  },
})
