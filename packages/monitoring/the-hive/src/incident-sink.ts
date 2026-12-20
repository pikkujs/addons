import type { TheHiveService } from './the-hive-api.service.js'
export function createTheHiveIncidentSink({
  id,
  client,
  source,
}: {
  id: string
  client: Pick<TheHiveService, 'call'>
  source: string
}) {
  if (!source.trim()) throw Error('TheHive requires an alert source')
  return {
    id,
    idempotent: false,
    async write(
      event: { event: string; incidentId?: string; severity?: string },
      deliveryId: string
    ) {
      if (event.event !== 'incident.declared' || !event.incidentId)
        throw Error('TheHive only accepts incident declarations')
      const result = await client.call<{ _id: string }>('POST', '/v1/alert', {
        type: 'pikku',
        source,
        sourceRef: event.incidentId,
        title: 'Pikku incident ' + event.incidentId,
        description: 'Pikku delivery ' + deliveryId,
        severity:
          event.severity === 'critical' ? 4 : event.severity === 'high' ? 3 : 2,
      })
      if (typeof result?._id !== 'string' || !result._id.trim())
        throw Error('Missing TheHive alert receipt')
      return { reference: result._id }
    },
  }
}
