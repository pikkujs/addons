import type { ElasticsearchService } from './elasticsearch-api.service.js'
export function createElasticsearchIncidentSink(options: {
  id: string
  client: Pick<ElasticsearchService, 'call'>
  index: string
}) {
  const { id, client, index } = options
  if (!/^[a-z0-9][a-z0-9._-]{0,254}$/.test(index))
    throw Error('Invalid incident index')
  return {
    id,
    idempotent: true,
    async write(
      event: {
        event: string
        at: number
        version: number
        incidentId?: string
        issueId?: string
        severity?: string
      },
      deliveryId: string
    ) {
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(deliveryId))
        throw Error('Invalid incident delivery ID')
      const receipt = await client.call<{ _id: string; result: string }>(
        'PUT',
        '/{indexId}/_doc/{documentId}',
        {
          indexId: index,
          documentId: deliveryId,
          '@timestamp': new Date(event.at).toISOString(),
          transition: event.event,
          incidentId: event.incidentId,
          issueId: event.issueId,
          severity: event.severity,
          version: event.version,
        }
      )
      if (
        receipt._id !== deliveryId ||
        !['created', 'updated'].includes(receipt.result)
      )
        throw Error('Missing Elasticsearch document receipt')
      return { reference: deliveryId }
    },
  }
}
