import type { GrafanaService } from './grafana-api.service.js'
export function createGrafanaIncidentSink({
  id,
  client,
}: {
  id: string
  client: Pick<GrafanaService, 'request'>
}) {
  return {
    id,
    idempotent: false,
    async write(
      event: { event: string; incidentId?: string; at: number },
      deliveryId: string
    ) {
      if (
        !event.incidentId ||
        ![
          'incident.declared',
          'incident.acknowledged',
          'incident.escalated',
          'incident.resolved',
        ].includes(event.event)
      )
        throw Error('Unsupported Grafana incident transition')
      const receipt = await client.request<{ id: number }>(
        'POST',
        'annotations',
        {
          body: {
            time: event.at,
            tags: ['pikku', 'incident', event.event],
            text:
              'Pikku ' +
              event.event +
              ' ' +
              event.incidentId +
              ' (' +
              deliveryId +
              ')',
          },
        }
      )
      if (!Number.isSafeInteger(receipt.id) || receipt.id < 1)
        throw Error('Missing Grafana annotation receipt')
      return { reference: String(receipt.id) }
    },
  }
}
