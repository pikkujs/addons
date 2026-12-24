export interface Signl4IncidentOptions {
  id: string
  teamSecret: string
  title: string
  fetch?: typeof globalThis.fetch
}

export function createSignl4IncidentSink(options: Signl4IncidentOptions) {
  const { id, teamSecret, title } = options
  if (!/^[A-Za-z0-9_-]+$/.test(teamSecret) || !title.trim())
    throw Error('Invalid SIGNL4 configuration')
  return {
    id,
    idempotent: false,
    paging: true,
    async write(
      event: { event: string; incidentId?: string },
      deliveryId: string
    ) {
      const status =
        event.event === 'incident.acknowledged'
          ? 'acknowledged'
          : event.event === 'incident.resolved'
            ? 'resolved'
            : event.event === 'incident.declared'
              ? 'new'
              : undefined
      if (!status || !event.incidentId)
        throw Error('Unsupported SIGNL4 incident transition')
      const reference = 'pikku:' + event.incidentId
      try {
        const response = await (options.fetch ?? globalThis.fetch)(
          'https://connect.signl4.com/webhook/' + teamSecret,
          {
            method: 'POST',
            redirect: 'error',
            signal: AbortSignal.timeout(15000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              Title: title,
              Message: event.event,
              deliveryId,
              'X-S4-ExternalID': reference,
              'X-S4-Status': status,
            }),
          }
        )
        if (!response.ok) throw Error('Rejected')
        return { reference }
      } catch {
        throw Error('SIGNL4 delivery failed')
      }
    },
  }
}
