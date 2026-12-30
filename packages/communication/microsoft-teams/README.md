# @pikku/addon-microsoft-teams

Consume the Microsoft Teams (Graph) API.

## Use it

```bash
bun add @pikku/addon-microsoft-teams
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'microsoft-teams', package: '@pikku/addon-microsoft-teams' })
```

## Secrets

- `MICROSOFT_TEAMS_OAUTH_APP` — OAuth2 app client id and secret for Microsoft Teams.

## Variables

- `MICROSOFT_TEAMS_BASE_URL` — The base URL for the Microsoft Teams API.

## Credentials

Each user connects their own.

- `microsoftTeams` — Consume the Microsoft Teams (Graph) API.

## Shared credentials

Connected once for the whole app.

- `microsoftTeamsWebhookSecret` — The clientState given when the Graph subscription was created.

## Functions

- `channelCreate` — Create a channel.
- `channelDelete` — Delete a channel.
- `channelGetAll` — Get many channels.
- `channelGet` — Get a channel.
- `channelMessageCreate` — Create a channel message.
- `channelMessageGetAll` — Get many channel messages.
- `channelUpdate` — Update a channel.
- `chatMessageCreate` — Create a chat message.
- `chatMessageGetAll` — Get many chat messages.
- `chatMessageGet` — Get a chat message.
- `chatMessageSendAndWait` — Send a chat message and wait for response.
- `microsoftTeamsWebhookReceive` — Read a Microsoft Teams webhook into trigger events.
- `taskCreate` — Create a task.
- `taskDelete` — Delete a task.
- `taskGetAll` — Get many tasks.
- `taskGet` — Get a task.
- `taskUpdate` — Update a task.
