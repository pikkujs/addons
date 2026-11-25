import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { sha256Hex } from '../../lib/crypto.js'
import { refuse } from '../../lib/errors.js'
import { ConfirmSubscriptionInput } from '../../lib/public.schemas.js'
import { Ok } from '../../lib/schemas.js'
import { clearOptedOut } from '../../lib/signup-limit.js'
import { parseIds } from '../../lib/subscribers.js'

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
      const signup = await trx
        .selectFrom('subscribersSignup')
        .selectAll()
        .where('tokenHash', '=', tokenHash)
        .where('expiresAt', '>', now)
        .executeTakeFirst()
      if (!signup) throw refuse('INVALID_LINK')

      // Removing the signup is what uses the token: of two concurrent uses one removes it.
      const used = await trx.deleteFrom('subscribersSignup').where('tokenHash', '=', tokenHash).executeTakeFirst()
      if (!used.numDeletedRows) throw refuse('INVALID_LINK')

      const subscriber = await trx
        .selectFrom('subscribersSubscriber')
        .selectAll()
        .where('email', '=', signup.email)
        .executeTakeFirst()
      if (!subscriber) throw refuse('INVALID_LINK')
      await trx
        .updateTable('subscribersSubscriber')
        .set({
          status: 'confirmed',
          name: signup.name ?? subscriber.name,
          locale: signup.locale ?? subscriber.locale,
          consentAt: now,
          consentSource: signup.source,
          unsubscribedAt: null,
          updatedAt: now,
        })
        .where('id', '=', subscriber.id)
        .execute()
      await trx.deleteFrom('subscribersSignup').where('email', '=', signup.email).execute()
      await clearOptedOut(trx, signup.email)

      const wanted = parseIds(signup.listIds)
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
