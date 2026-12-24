import type { ServicenowService } from './servicenow-api.service.js'
export interface ServiceNowIncidentOptions {
  id: string
  client: Pick<ServicenowService, 'call'>
  title: string
  acknowledgedState: string
  resolvedState: string
  closeCode: string
}
export function createServiceNowIncidentSink(
  options: ServiceNowIncidentOptions
) {
  const { id, client, title, acknowledgedState, resolvedState, closeCode } =
    options
  if (
    ![title, acknowledgedState, resolvedState, closeCode].every((s) => s.trim())
  )
    throw Error('Incomplete ServiceNow incident mapping')
  return {
    id,
    idempotent: false,
    async write(
      event: { event: string; incidentId?: string; severity?: string },
      deliveryId: string
    ) {
      const key = event.incidentId
      if (
        !key ||
        !/^[a-zA-Z0-9_-]{1,100}$/.test(key) ||
        ![
          'incident.declared',
          'incident.escalated',
          'incident.acknowledged',
          'incident.resolved',
        ].includes(event.event)
      )
        throw Error('Unsupported ServiceNow transition')
      const correlation = 'pikku:' + key
      const { result } = await client.call<{ result: { sys_id: string }[] }>(
        'GET',
        '/now/table/incident',
        {
          sysparm_query: 'correlation_id=' + correlation,
          sysparm_fields: 'sys_id',
          sysparm_limit: 2,
        }
      )
      if (!Array.isArray(result) || result.length > 1)
        throw Error('Ambiguous ServiceNow correlation')
      const urgency =
        event.severity === 'critical'
          ? '1'
          : event.severity === 'high'
            ? '2'
            : '3'
      if (result.length === 0) {
        if (event.event !== 'incident.declared')
          throw Error('ServiceNow incident is missing')
        const created = await client.call<{ result: { sys_id: string } }>(
          'POST',
          '/now/table/incident',
          {
            short_description: title,
            correlation_id: correlation,
            urgency,
            description: 'Pikku delivery ' + deliveryId,
          }
        )
        if (!/^[a-f0-9]{32}$/i.test(created.result?.sys_id ?? ''))
          throw Error('Missing ServiceNow incident receipt')
        return { reference: created.result.sys_id }
      }
      const reference = result[0].sys_id
      if (!/^[a-f0-9]{32}$/i.test(reference))
        throw Error('Invalid ServiceNow incident reference')
      if (event.event !== 'incident.declared') {
        const update =
          event.event === 'incident.resolved'
            ? {
                state: resolvedState,
                close_code: closeCode,
                close_notes: 'Resolved in Pikku',
              }
            : event.event === 'incident.acknowledged'
              ? { state: acknowledgedState }
              : { urgency }
        const updated = await client.call<{ result: { sys_id: string } }>(
          'PATCH',
          '/now/table/incident/{incidentId}',
          { incidentId: reference, ...update }
        )
        if (updated.result?.sys_id !== reference)
          throw Error('Missing ServiceNow update receipt')
      }
      return { reference }
    },
  }
}
