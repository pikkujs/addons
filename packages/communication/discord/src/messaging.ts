import type { DiscordService } from './discord-api.service.js'

function destination(value: unknown) {
  if (typeof value !== 'string' || !/^\d{1,20}$/.test(value))
    throw Error('Expected a Discord channel ID')
  return value
}

export function createDiscordConnector(
  client: Pick<DiscordService, 'request'>,
) {
  return {
    destination,
    async send({ to, text }: { to: string; text: string }) {
      const result = await client.request<{ id: string }>(
        'POST',
        `/channels/${destination(to)}/messages`,
        { body: { content: text, allowed_mentions: { parse: [] } } },
      )
      if (!result.id) throw Error('Discord did not confirm delivery')
      return { reference: result.id }
    },
  }
}
