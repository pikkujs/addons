# Routed text delivery

Use the addon service with a credential authorized for the current partition. The connector subpath has no generated RPC dependencies.

```ts
import { createMessaging, createTextProvider } from '@pikku/core/messaging'
import { createSlackConnector } from '@pikku/addon-slack/messaging'

const messaging = createMessaging({
  messages: { incidentDeclared },
  enqueue: router.sender('incident-worker'),
}).add('slack', createTextProvider(createSlackConnector(slack)))

await messaging.slack.send({ to: 'C123', text: 'Direct message' })
```

| Addon subpath | Factory | Destination |
| --- | --- | --- |
| @pikku/addon-slack/messaging | createSlackConnector | Slack channel ID |
| @pikku/addon-discord/messaging | createDiscordConnector | Discord channel ID string |
| @pikku/addon-microsoft-teams/messaging | createTeamsConnector | Object with teamId and channelId |
| @pikku/addon-whatsapp/messaging | createWhatsAppConnector | Phone number with country code, digits only |

Use a second argument to `createTextProvider` to resolve the correct authenticated connector for a partition, connection and credential ID. The default connector is reserved for the default credential. These transports send plain text and do not claim idempotency. Reconcile ambiguous outcomes before resending. Use the existing WhatsApp template operation for template messages.

Build the four packages and run `node scripts/check-messaging.mjs /path/to/pikku` against a local Pikku build. This checks package exports, generated TypeScript declarations and HTTP request bodies without contacting providers.
