import { pikkuFunc } from '#pikku/addon/function'
import {
  GetBroadcastInput,
  GetBroadcastOutput,
  ListBroadcastsInput,
  ListBroadcastsOutput,
} from '../../lib/broadcast.schemas.js'
import { describeBroadcasts } from '../../lib/broadcasts.js'
import { refuse } from '../../lib/errors.js'
import { parseIds } from '../../lib/subscribers.js'

export const listBroadcasts = pikkuFunc({
  description: 'List broadcasts, newest first, with how many recipients are in each state',
  node: { displayName: 'List Broadcasts', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: ListBroadcastsInput,
  output: ListBroadcastsOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const rows = await kysely
      .selectFrom('subscribersBroadcast')
      .selectAll()
      .orderBy('createdAt', 'desc')
      .orderBy('id')
      .limit(data.limit ?? 20)
      .offset(data.offset ?? 0)
      .execute()
    return { broadcasts: await describeBroadcasts(kysely, rows) }
  },
})

export const getBroadcast = pikkuFunc({
  description: 'One broadcast with its counts and the recipients that failed, were skipped or have no recorded outcome',
  node: { displayName: 'Get Broadcast', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: GetBroadcastInput,
  output: GetBroadcastOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const row = await kysely
      .selectFrom('subscribersBroadcast')
      .selectAll()
      .where('id', '=', data.broadcastId)
      .executeTakeFirst()
    if (!row) throw refuse('NOT_FOUND')
    const [broadcast] = await describeBroadcasts(kysely, [row])
    const problems = await kysely
      .selectFrom('subscribersSend')
      .leftJoin('subscribersSubscriber', 'subscribersSubscriber.id', 'subscribersSend.subscriberId')
      .select([
        'subscribersSend.subscriberId',
        'subscribersSubscriber.email',
        'subscribersSend.status',
        'subscribersSend.detail',
      ])
      .where('subscribersSend.broadcastId', '=', row.id)
      .where('subscribersSend.status', 'in', ['sending', 'failed', 'skipped'])
      .orderBy('subscribersSend.id')
      .limit(100)
      .offset(data.problemOffset ?? 0)
      .execute()
    return {
      ...broadcast!,
      listIds: parseIds(row.listIds),
      tagIds: parseIds(row.tagIds),
      problems: problems.map((problem) => ({ ...problem, status: problem.status as 'sending' | 'failed' | 'skipped' })),
    }
  },
})
