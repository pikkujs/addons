import type { Kysely, Selectable } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'

type Row = Selectable<SubscribersDatabase['subscribersSubscriber']>

/** What clears the outstanding signup, so its emailed link stops working. */
export const NO_PENDING_SIGNUP = {
  confirmTokenHash: null,
  confirmExpiresAt: null,
  confirmRequestId: null,
  pendingName: null,
  pendingLocale: null,
  pendingSource: null,
  pendingListIds: null,
} satisfies Partial<Row>

export const markUnsubscribed = async (kysely: Kysely<SubscribersDatabase>, id: string): Promise<boolean> => {
  const now = new Date().toISOString()
  const result = await kysely
    .updateTable('subscribersSubscriber')
    .set((eb) => ({
      ...NO_PENDING_SIGNUP,
      status: 'unsubscribed' as const,
      unsubscribedAt: eb.fn.coalesce('unsubscribedAt', eb.val(now)),
      updatedAt: now,
    }))
    .where('id', '=', id)
    .executeTakeFirst()
  return !!result.numUpdatedRows
}

export const parseIds = (value: string | null): string[] => (value ? (JSON.parse(value) as string[]) : [])
