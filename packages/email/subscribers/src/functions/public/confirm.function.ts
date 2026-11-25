import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { sha256Hex } from '../../lib/crypto.js'
import { refuse } from '../../lib/errors.js'
import { ConfirmSubscriptionInput } from '../../lib/public.schemas.js'
import { Ok } from '../../lib/schemas.js'
import { NO_PENDING_SIGNUP, parseIds } from '../../lib/subscribers.js'

export const confirmSubscription = pikkuSessionlessFunc({
  description: 'Confirm a signup with the token from its confirmation email. The token works once and expires',
  node: { displayName: 'Confirm Subscription', category: 'Signup', type: 'action' },
  expose: true,
  auth: false,
  input: ConfirmSubscriptionInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const tokenHash = await sha256Hex(data.token)
    const now = new Date().toISOString()
    await kysely.transaction().execute(async (trx) => {
      const subscriber = await trx
        .selectFrom('subscribersSubscriber')
        .selectAll()
        .where('confirmTokenHash', '=', tokenHash)
        .where('confirmExpiresAt', '>', now)
        .executeTakeFirst()
      if (!subscriber) throw refuse('INVALID_LINK')

      // Conditional on the token, so of two concurrent uses one applies it.
      const confirmed = await trx
        .updateTable('subscribersSubscriber')
        .set({
          ...NO_PENDING_SIGNUP,
          status: 'confirmed',
          name: subscriber.pendingName ?? subscriber.name,
          locale: subscriber.pendingLocale ?? subscriber.locale,
          consentAt: now,
          consentSource: subscriber.pendingSource,
          unsubscribedAt: null,
          updatedAt: now,
        })
        .where('id', '=', subscriber.id)
        .where('confirmTokenHash', '=', tokenHash)
        .executeTakeFirst()
      if (!confirmed.numUpdatedRows) throw refuse('INVALID_LINK')

      const wanted = parseIds(subscriber.pendingListIds)
      if (!wanted.length) return
      const lists = await trx.selectFrom('subscribersList').select('id').where('id', 'in', wanted).execute()
      if (!lists.length) return
      await trx
        .insertInto('subscribersListMember')
        .values(lists.map((list) => ({ listId: list.id, subscriberId: subscriber.id })))
        .onConflict((conflict) => conflict.columns(['listId', 'subscriberId']).doNothing())
        .execute()
    })
    return { ok: true }
  },
})
