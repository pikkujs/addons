import type { SlackService } from './slack-api.service.js'

function destination(value: unknown) {
  if (typeof value !== 'string' || !/^[CGD][A-Z0-9]+$/.test(value))
    throw Error('Expected a Slack channel ID')
  return value
}

export function createSlackConnector(client: Pick<SlackService, 'call'>) {
  return {
    destination,
    async send({ to, text }: { to: string; text: string }) {
      const result = await client.call<{ ok: boolean; ts?: string }>(
        'POST',
        '/chat.postMessage',
        {
          channel: destination(to),
          text: text
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;'),
          mrkdwn: false,
          link_names: false,
          unfurl_links: false,
          unfurl_media: false,
        },
      )
      if (!result.ok || !result.ts)
        throw Error('Slack did not confirm delivery')
      return { reference: result.ts }
    },
  }
}
