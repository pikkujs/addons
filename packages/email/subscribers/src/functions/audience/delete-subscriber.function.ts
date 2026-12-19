import { pikkuFunc } from '#pikku/addon/function'
import { IdInput } from '../../lib/audience.schemas.js'
import { refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'

export const deleteSubscriber = pikkuFunc({
  description:
    'Erase a subscriber with their lists, tags and outstanding signups. A suppression of the address stays, as do send records, which hold no address',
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
      const subscriber = await trx
        .selectFrom('subscribersSubscriber')
        .select('email')
        .where('id', '=', data.id)
        .executeTakeFirst()
      if (!subscriber) throw refuse('NOT_FOUND')
      await trx.deleteFrom('subscribersSignup').where('email', '=', subscriber.email).execute()
      await trx.deleteFrom('subscribersSubscriber').where('id', '=', data.id).execute()
    })
    return { ok: true }
  },
})
