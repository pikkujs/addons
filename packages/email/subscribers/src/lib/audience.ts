import type { Kysely } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'
import { sha256Hex } from './crypto.js'
import { refuse } from './errors.js'
import { unique } from './input.js'
import { MAX_LISTS, MAX_RECIPIENTS, MAX_TAGS } from './schemas.js'

export interface AudienceSelection {
  listIds: string[]
  tagIds: string[]
}

export const requireSelection = (listIds: readonly string[], tagIds: readonly string[]): AudienceSelection => {
  const selection = { listIds: unique(listIds), tagIds: unique(tagIds) }
  if (!selection.listIds.length && !selection.tagIds.length) {
    throw refuse('INVALID_INPUT', 'choose at least one list or tag')
  }
  if (selection.listIds.length > MAX_LISTS || selection.tagIds.length > MAX_TAGS) {
    throw refuse('INVALID_INPUT', 'too many lists or tags')
  }
  return selection
}

export const requireKnownIds = async (
  kysely: Kysely<SubscribersDatabase>,
  { listIds, tagIds }: AudienceSelection
): Promise<void> => {
  if (listIds.length) {
    const found = await kysely.selectFrom('subscribersList').select('id').where('id', 'in', listIds).execute()
    if (found.length !== listIds.length) throw refuse('UNKNOWN_AUDIENCE')
  }
  if (tagIds.length) {
    const found = await kysely.selectFrom('subscribersTag').select('id').where('id', 'in', tagIds).execute()
    if (found.length !== tagIds.length) throw refuse('UNKNOWN_AUDIENCE')
  }
}

/**
 * Who a send to this selection would reach: confirmed, not suppressed, in any of
 * the lists or carrying any of the tags, each once. One more than the maximum is
 * returned when the audience is too large.
 */
export const resolveRecipients = async (
  kysely: Kysely<SubscribersDatabase>,
  { listIds, tagIds }: AudienceSelection
): Promise<string[]> => {
  const rows = await kysely
    .selectFrom('subscribersSubscriber')
    .select('id')
    .where('status', '=', 'confirmed')
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom('subscribersSuppression')
            .select('subscribersSuppression.email')
            .whereRef('subscribersSuppression.email', '=', 'subscribersSubscriber.email')
        )
      )
    )
    .where(({ or, exists, selectFrom }) =>
      or([
        ...(listIds.length
          ? [
              exists(
                selectFrom('subscribersListMember')
                  .select('subscribersListMember.listId')
                  .whereRef('subscribersListMember.subscriberId', '=', 'subscribersSubscriber.id')
                  .where('subscribersListMember.listId', 'in', listIds)
              ),
            ]
          : []),
        ...(tagIds.length
          ? [
              exists(
                selectFrom('subscribersSubscriberTag')
                  .select('subscribersSubscriberTag.tagId')
                  .whereRef('subscribersSubscriberTag.subscriberId', '=', 'subscribersSubscriber.id')
                  .where('subscribersSubscriberTag.tagId', 'in', tagIds)
              ),
            ]
          : []),
      ])
    )
    .orderBy('id')
    .limit(MAX_RECIPIENTS + 1)
    .execute()
  return rows.map((row) => row.id)
}

/** Names the selection and exactly who is in it. */
export const hashAudience = (selection: AudienceSelection, recipients: readonly string[]): Promise<string> =>
  sha256Hex(JSON.stringify([selection.listIds, selection.tagIds, [...recipients].sort()]))
