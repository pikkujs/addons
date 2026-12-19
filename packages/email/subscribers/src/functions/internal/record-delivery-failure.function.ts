import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { requireEmail } from '../../lib/input.js'
import { DeliveryFailureInput, Ok } from '../../lib/internal.schemas.js'

/**
 * Not exposed, and without a scope because a provider's webhook has no session.
 * The application calls it after verifying the webhook's signature.
 */
export const recordDeliveryFailure = pikkuSessionlessFunc({
  description: 'Server only: suppress an address that bounced or complained, so no email is sent to it again',
  node: { displayName: 'Record Delivery Failure', category: 'Internal', type: 'action' },
  input: DeliveryFailureInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    await kysely
      .insertInto('subscribersSuppression')
      .values({ email: requireEmail(data.email), reason: data.reason, createdAt: new Date().toISOString() })
      .onConflict((conflict) =>
        // A complaint is never downgraded to a bounce.
        data.reason === 'complained'
          ? conflict.column('email').doUpdateSet({ reason: data.reason })
          : conflict.column('email').doNothing()
      )
      .execute()
    return { ok: true }
  },
})
