import type { SentryService } from './sentry-api.service.js'
export interface SentryIssueOptions {
  id: string
  organization: string
  client: Pick<SentryService, 'request'>
  resolveGroup: (issueId: string) => Promise<string | undefined>
  capture?: (payload: {
    event_id: string
    timestamp: number
    level: 'error'
    message: string
    fingerprint: string[]
  }) => Promise<string>
}
export function createSentryIssueSink({
  id,
  organization,
  client,
  resolveGroup,
  capture,
}: SentryIssueOptions) {
  if (!/^[a-zA-Z0-9_-]+$/.test(organization))
    throw Error('Invalid Sentry organization')
  return {
    id,
    idempotent: false,
    async write(
      event: { event: string; issueId?: string; at: number },
      deliveryId: string
    ) {
      const key = event.issueId
      const status =
        event.event === 'issue.resolved'
          ? 'resolved'
          : event.event === 'issue.ignored'
            ? 'ignored'
            : event.event === 'issue.opened' || event.event === 'issue.reopened'
              ? 'unresolved'
              : undefined
      if (!key || !status) throw Error('Unsupported Sentry issue transition')
      const group = await resolveGroup(key)
      if (group === undefined && capture && status === 'unresolved') {
        const event_id = deliveryId.replaceAll('-', '').toLowerCase()
        if (!/^[0-9a-f]{32}$/.test(event_id))
          throw Error('Expected a UUID delivery ID')
        const receipt = await capture({
          event_id,
          timestamp: event.at / 1000,
          level: 'error',
          message: 'Pikku issue',
          fingerprint: ['pikku', key],
        })
        if (receipt !== event_id) throw Error('Missing Sentry event receipt')
        return { reference: 'event:' + event_id }
      }
      if (!group || !/^\d+$/.test(group))
        throw Error('A scoped Sentry issue mapping is required')
      const updated = await client.request<{ id: string; status: string }>(
        'PUT',
        '/api/0/organizations/' + organization + '/issues/' + group + '/',
        { body: { status } }
      )
      if (updated.id !== group || updated.status !== status)
        throw Error('Missing Sentry issue receipt')
      return { reference: 'issue:' + group }
    },
  }
}
