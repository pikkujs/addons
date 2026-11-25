import type { Kysely } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'
import { markOptedOut } from './signup-limit.js'

/**
 * Unsubscribes, drops every outstanding signup so its emailed link stops
 * working, and holds the mailbox to the allowance of one that opted out.
 */
export const markUnsubscribed = async (kysely: Kysely<SubscribersDatabase>, id: string): Promise<boolean> =>
  await kysely.transaction().execute(async (trx) => {
    const now = new Date().toISOString()
    const result = await trx
      .updateTable('subscribersSubscriber')
      .set((eb) => ({
        status: 'unsubscribed' as const,
        unsubscribedAt: eb.fn.coalesce('unsubscribedAt', eb.val(now)),
        updatedAt: now,
      }))
      .where('id', '=', id)
      .executeTakeFirst()
    if (!result.numUpdatedRows) return false
    const { email } = await trx
      .selectFrom('subscribersSubscriber')
      .select('email')
      .where('id', '=', id)
      .executeTakeFirstOrThrow()
    await trx.deleteFrom('subscribersSignup').where('email', '=', email).execute()
    await markOptedOut(trx, email)
    return true
  })

export const parseIds = (value: string | null): string[] => (value ? (JSON.parse(value) as string[]) : [])
