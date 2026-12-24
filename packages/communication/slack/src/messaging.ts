/**
 * Slack messaging adapter for Pikku.
 *
 * Provides a `MessagingAdapter` implementation that bridges Slack Events API
 * with Pikku's messaging system, plus helpers for OAuth, slash commands,
 * and message formatting.
 *
 * @module @pikku/addon-slack/messaging
 */
import type { SlackService } from './slack-api.service.js'

export {
  SlackMessagingAdapter,
  type SlackInboundMessage,
  type SlackOutboundMessage,
  type SlackMessageMetadata,
} from './slack-messaging-adapter.js'
export { SlackMessagingHelper } from './slack-messaging-helper.js'
export {
  parseSlashCommand,
  respondToSlashCommand,
  type ParsedSlashCommand,
  type SlackCommandResponse,
} from './slack-commands.js'
export {
  exchangeSlackOAuthCode,
  buildSlackInstallUrl,
  RECOMMENDED_BOT_SCOPES,
  type SlackOAuthResult,
} from './slack-oauth.js'
export { verifySlackSignature } from './slack-signature.js'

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
