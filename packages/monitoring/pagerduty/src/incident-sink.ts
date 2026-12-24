type PagerDutyEvent = {
  event: string
  incidentId?: string
  severity?: string
  at: number
}

export interface PagerDutyIncidentOptions {
  id: string
  routingKey: string
  source: string
  region?: 'us' | 'eu'
  fetch?: typeof globalThis.fetch
}

function retryDelay(headers: Headers) {
  const value = headers.get('retry-after')?.trim()
  const minimum = 120000
  if (!value) return minimum
  const delay = /^\d+$/.test(value)
    ? Number(value) * 1000
    : Date.parse(value) - Date.now()
  if (Number.isNaN(delay)) return minimum
  if (!Number.isSafeInteger(delay + Date.now()))
    throw Error('Invalid PagerDuty retry interval')
  return Math.max(minimum, delay)
}

export function createPagerDutyIncidentSink(options: PagerDutyIncidentOptions) {
  const { id, routingKey, source } = options
  if (!routingKey.trim() || !source.trim())
    throw Error('PagerDuty requires a routing key and source')
  const endpoint =
    options.region === 'eu'
      ? 'https://events.eu.pagerduty.com/v2/enqueue'
      : 'https://events.pagerduty.com/v2/enqueue'
  return {
    id,
    idempotent: false,
    paging: true,
    async write(event: PagerDutyEvent, deliveryId: string) {
      const action =
        event.event === 'incident.acknowledged'
          ? 'acknowledge'
          : event.event === 'incident.resolved'
            ? 'resolve'
            : event.event === 'incident.declared' ||
                event.event === 'incident.escalated'
              ? 'trigger'
              : undefined
      if (!action || !event.incidentId)
        throw Error('Unsupported PagerDuty incident transition')
      const key = 'pikku:' + event.incidentId
      const severity =
        event.severity === 'critical'
          ? 'critical'
          : event.severity === 'high'
            ? 'error'
            : 'warning'
      const response = await (options.fetch ?? globalThis.fetch)(endpoint, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routing_key: routingKey,
          event_action: action,
          dedup_key: key,
          payload:
            action === 'trigger'
              ? {
                  summary: source + ' incident ' + event.incidentId,
                  source,
                  severity,
                  timestamp: new Date(event.at).toISOString(),
                  custom_details: { deliveryId, transition: event.event },
                }
              : undefined,
        }),
      })
      if (response.status === 429)
        return {
          status: 'rejected',
          retryable: true,
          retryAfterMs: retryDelay(response.headers),
        } as const
      if (response.status === 400)
        return { status: 'rejected', retryable: false } as const
      if (response.status !== 202)
        throw Error('PagerDuty rejected the event (' + response.status + ')')
      const receipt = (await response.json()) as {
        status?: string
        dedup_key?: string
      }
      if (receipt.status !== 'success' || receipt.dedup_key !== key)
        throw Error('Missing PagerDuty event receipt')
      return { reference: key }
    },
  }
}
