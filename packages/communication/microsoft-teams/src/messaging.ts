import type { MicrosoftTeamsService } from './microsoft-teams-api.service.js'

interface TeamsDestination {
  teamId: string
  channelId: string
}

function destination(value: unknown): TeamsDestination {
  if (!value || typeof value !== 'object')
    throw Error('Expected a Teams destination')
  const { teamId, channelId } = value as Partial<TeamsDestination>
  if (
    typeof teamId !== 'string' ||
    !/^[a-zA-Z0-9-]+$/.test(teamId) ||
    typeof channelId !== 'string' ||
    !/^[a-zA-Z0-9][a-zA-Z0-9:@._-]*$/.test(channelId)
  )
    throw Error('Expected Teams team and channel IDs')
  return { teamId, channelId }
}

export function createTeamsConnector(
  client: Pick<MicrosoftTeamsService, 'call'>,
) {
  return {
    destination,
    async send({ to, text }: { to: TeamsDestination; text: string }) {
      const result = await client.call<{ id: string }>(
        'POST',
        '/teams/{teamId}/channels/{channelId}/messages',
        { ...destination(to), body: { contentType: 'text', content: text } },
      )
      if (!result.id) throw Error('Teams did not confirm delivery')
      return { reference: result.id }
    },
  }
}
