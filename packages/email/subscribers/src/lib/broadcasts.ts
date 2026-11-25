import type { Kysely, Selectable } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'

type Broadcast = Selectable<SubscribersDatabase['subscribersBroadcast']>

const emptyCounts = () => ({ pending: 0, sending: 0, sent: 0, failed: 0, skipped: 0 })

export const describeBroadcasts = async (kysely: Kysely<SubscribersDatabase>, rows: Broadcast[]) => {
  const grouped = rows.length
    ? await kysely
        .selectFrom('subscribersSend')
        .select((eb) => ['broadcastId', 'status', eb.fn.countAll().as('total')])
        .where(
          'broadcastId',
          'in',
          rows.map((row) => row.id)
        )
        .groupBy(['broadcastId', 'status'])
        .execute()
    : []
  return rows.map((row) => {
    const counts = emptyCounts()
    for (const group of grouped) {
      if (group.broadcastId === row.id) counts[group.status] = Number(group.total)
    }
    return {
      id: row.id,
      templateName: row.templateName,
      templateVersion: row.templateVersion,
      status: row.status,
      haltReason: row.haltReason,
      recipientCount: row.recipientCount,
      createdAt: row.createdAt,
      completedAt: row.completedAt,
      counts,
    }
  })
}
