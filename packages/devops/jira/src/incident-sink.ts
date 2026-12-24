import type { JiraService } from './jira-api.service.js'
export function createJiraIssueSink({
  id,
  client,
  projectId,
  issueTypeId,
}: {
  id: string
  client: Pick<JiraService, 'call'>
  projectId: string
  issueTypeId: string
}) {
  if (!projectId.trim() || !issueTypeId.trim())
    throw Error('Jira requires a project and issue type')
  return {
    id,
    idempotent: false,
    async write(
      event: { event: string; issueId?: string; incidentId?: string },
      deliveryId: string
    ) {
      const key =
        event.event === 'issue.opened'
          ? event.issueId
          : event.event === 'fix.requested'
            ? event.incidentId
            : undefined
      if (!key) throw Error('Unsupported Jira issue transition')
      const result = await client.call<{ key: string }>(
        'POST',
        '/rest/api/3/issue',
        {
          fields: {
            project: { id: projectId },
            issuetype: { id: issueTypeId },
            summary: 'Pikku ' + event.event + ' ' + key,
            labels: ['pikku', 'delivery-' + deliveryId],
          },
        }
      )
      if (typeof result?.key !== 'string' || !result.key.trim())
        throw Error('Missing Jira issue receipt')
      return { reference: result.key }
    },
  }
}
