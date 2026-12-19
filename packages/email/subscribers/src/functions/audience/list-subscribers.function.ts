import { pikkuFunc } from '#pikku/addon/function'
import { ListSubscribersInput, ListSubscribersOutput } from '../../lib/audience.schemas.js'

export const listSubscribers = pikkuFunc({
  description: 'List subscribers, newest first, filtered by status, list, tag or exact address',
  node: { displayName: 'List Subscribers', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: ListSubscribersInput,
  output: ListSubscribersOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    let query = kysely.selectFrom('subscribersSubscriber')
    if (data.status) query = query.where('status', '=', data.status)
    if (data.email) query = query.where('subscribersSubscriber.email', '=', data.email.toLowerCase())
    const { listId, tagId } = data
    if (listId) {
      query = query.where('id', 'in', (eb) =>
        eb.selectFrom('subscribersListMember').select('subscriberId').where('listId', '=', listId)
      )
    }
    if (tagId) {
      query = query.where('id', 'in', (eb) =>
        eb.selectFrom('subscribersSubscriberTag').select('subscriberId').where('tagId', '=', tagId)
      )
    }

    const { total } = await query.select((eb) => eb.fn.countAll().as('total')).executeTakeFirstOrThrow()
    const rows = await query
      .leftJoin('subscribersSuppression', 'subscribersSuppression.email', 'subscribersSubscriber.email')
      .select([
        'subscribersSubscriber.id',
        'subscribersSubscriber.email',
        'subscribersSubscriber.appUserId',
        'subscribersSubscriber.name',
        'subscribersSubscriber.locale',
        'subscribersSubscriber.status',
        'subscribersSubscriber.consentAt',
        'subscribersSubscriber.consentSource',
        'subscribersSubscriber.unsubscribedAt',
        'subscribersSubscriber.createdAt',
        'subscribersSuppression.reason as suppressed',
      ])
      .orderBy('subscribersSubscriber.createdAt', 'desc')
      .orderBy('subscribersSubscriber.id')
      .limit(data.limit ?? 50)
      .offset(data.offset ?? 0)
      .execute()

    const ids = rows.map((row) => row.id)
    const memberships = ids.length
      ? await kysely.selectFrom('subscribersListMember').selectAll().where('subscriberId', 'in', ids).execute()
      : []
    const taggings = ids.length
      ? await kysely.selectFrom('subscribersSubscriberTag').selectAll().where('subscriberId', 'in', ids).execute()
      : []

    return {
      total: Number(total),
      subscribers: rows.map((row) => ({
        ...row,
        listIds: memberships.filter((member) => member.subscriberId === row.id).map((member) => member.listId),
        tagIds: taggings.filter((tagging) => tagging.subscriberId === row.id).map((tagging) => tagging.tagId),
      })),
    }
  },
})
