import { pikkuFunc } from '#pikku/addon/function'
import { UpdateSubscriberInput } from '../../lib/audience.schemas.js'
import { requireKnownIds } from '../../lib/audience.js'
import { refuse } from '../../lib/errors.js'
import { requireLocale, requireName, unique } from '../../lib/input.js'
import { Ok } from '../../lib/schemas.js'

export const updateSubscriber = pikkuFunc({
  description:
    "Change a subscriber's name, locale, linked app account, lists and tags. The address and the signup status cannot be changed",
  node: { displayName: 'Update Subscriber', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: UpdateSubscriberInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const listIds = data.listIds && unique(data.listIds)
    const tagIds = data.tagIds && unique(data.tagIds)
    await requireKnownIds(kysely, { listIds: listIds ?? [], tagIds: tagIds ?? [] })
    const fields = {
      ...(data.name !== undefined && { name: data.name === null ? null : requireName(data.name) || null }),
      ...(data.locale !== undefined && { locale: data.locale === null ? null : requireLocale(data.locale) }),
      ...(data.appUserId !== undefined && { appUserId: data.appUserId }),
      updatedAt: new Date().toISOString(),
    }
    await kysely.transaction().execute(async (trx) => {
      const updated = await trx.updateTable('subscribersSubscriber').set(fields).where('id', '=', data.id).executeTakeFirst()
      if (!updated.numUpdatedRows) throw refuse('NOT_FOUND')
      if (listIds) {
        await trx.deleteFrom('subscribersListMember').where('subscriberId', '=', data.id).execute()
        if (listIds.length) {
          await trx
            .insertInto('subscribersListMember')
            .values(listIds.map((listId) => ({ listId, subscriberId: data.id })))
            .execute()
        }
      }
      if (tagIds) {
        await trx.deleteFrom('subscribersSubscriberTag').where('subscriberId', '=', data.id).execute()
        if (tagIds.length) {
          await trx
            .insertInto('subscribersSubscriberTag')
            .values(tagIds.map((tagId) => ({ tagId, subscriberId: data.id })))
            .execute()
        }
      }
    })
    return { ok: true }
  },
})
