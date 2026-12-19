import type { Kysely } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'
import { purgeLimits } from './signup-limit.js'

export const CONFIRM_TOKEN_HOURS = 48

export const signupExpiry = (now = new Date()): string =>
  new Date(now.getTime() + CONFIRM_TOKEN_HOURS * 3_600_000).toISOString()

/**
 * Removes what an unanswered signup left: expired requests, and pending
 * subscribers who are older than the token window and have no live request.
 * `limit` bounds the subscribers removed in one call.
 */
export const purgeExpired = async (kysely: Kysely<SubscribersDatabase>, limit: number): Promise<number> => {
  const now = new Date()
  const stamp = now.toISOString()
  await kysely.deleteFrom('subscribersSignup').where('expiresAt', '<', stamp).execute()
  await purgeLimits(kysely, now)

  const oldest = new Date(now.getTime() - CONFIRM_TOKEN_HOURS * 3_600_000).toISOString()
  return await kysely.transaction().execute(async (trx) => {
    const stale = await trx
      .selectFrom('subscribersSubscriber')
      .select('id')
      .where('status', '=', 'pending')
      .where('createdAt', '<', oldest)
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('subscribersSignup')
              .select('subscribersSignup.requestId')
              .whereRef('subscribersSignup.email', '=', 'subscribersSubscriber.email')
          )
        )
      )
      .limit(limit)
      .execute()
    if (!stale.length) return 0
    const ids = stale.map((row) => row.id)
    await trx.deleteFrom('subscribersListMember').where('subscriberId', 'in', ids).execute()
    await trx.deleteFrom('subscribersSubscriberTag').where('subscriberId', 'in', ids).execute()
    const removed = await trx
      .deleteFrom('subscribersSubscriber')
      .where('id', 'in', ids)
      .where('status', '=', 'pending')
      .executeTakeFirst()
    return Number(removed.numDeletedRows)
  })
}
