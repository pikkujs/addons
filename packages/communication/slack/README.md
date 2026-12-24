# @pikku/addon-slack

Slack integration for Pikku

## Setup

1. Add icon SVG at `slack.svg`
2. Update secret schema with required fields
3. Implement API service methods
4. Create function files for each operation
5. Export functions in `src/index.ts`
6. Build: `bun install && bun run pikku && bun run build`

## Receiving messages

```ts
import { SlackMessagingAdapter } from '@pikku/addon-slack/messaging'
import { wireMessaging } from '#pikku/messaging'
import { onSlackMessage } from './slack.function.js'

wireMessaging({
  name: 'slack',
  type: 'webhook',
  route: '/messaging/slack',
  adapter: new SlackMessagingAdapter({
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
    tokenResolver: async () => process.env.SLACK_BOT_TOKEN!,
  }),
  func: onSlackMessage,
  auth: false,
})
```

This example serves one workspace. For several, look the bot token up by team ID in `tokenResolver`. The adapter rejects a request whose Slack signature does not match before your handler runs. Return a message from the handler, or call `wire.messaging.reply(...)`, to answer in the original thread.
