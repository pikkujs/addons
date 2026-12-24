import type { LinearService } from './linear-api.service.js'

const query = `mutation CreatePikkuIssue($input: IssueCreateInput!) {
  issueCreate(input: $input) { success issue { id } }
}`

export function createLinearIssueSink({
  id,
  client,
  teamId,
}: {
  id: string
  client: Pick<LinearService, 'call'>
  teamId: string
}) {
  if (!teamId.trim()) throw Error('Linear requires a team')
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
      if (!key) throw Error('Unsupported Linear issue transition')
      const result = await client.call<{
        errors?: unknown[]
        data?: { issueCreate?: { success: boolean; issue?: { id: string } } }
      }>('POST', '/graphql', {
        query,
        variables: {
          input: {
            teamId,
            title: 'Pikku ' + event.event + ' ' + key,
            description: 'Pikku delivery ' + deliveryId,
          },
        },
      })
      const created = result.data?.issueCreate
      if (result.errors?.length || !created?.success || !created.issue?.id)
        throw Error('Missing Linear issue receipt')
      return { reference: created.issue.id }
    },
  }
}
