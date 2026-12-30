# @pikku/addon-twist

Consume the Twist team messaging API.

## Use it

```bash
bun add @pikku/addon-twist
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'twist', package: '@pikku/addon-twist' })
```

## Secrets

- `TWIST_OAUTH_APP` — OAuth2 app client id and secret for Twist.

## Variables

- `TWIST_BASE_URL` — The base URL for the Twist API.

## Credentials

Each user connects their own.

- `twist` — Consume the Twist team messaging API.

## Functions

- `channelArchive` — Archive a channel.
- `channelCreate` — Add a channel.
- `channelDelete` — Remove a channel.
- `channelGetAll` — Get all channels.
- `channelGet` — Get a channel.
- `channelUnarchive` — Unarchive a channel.
- `channelUpdate` — Update a channel.
- `commentCreate` — Add a comment.
- `commentDelete` — Remove a comment.
- `commentGetAll` — Get all comments.
- `commentGet` — Get a comment.
- `commentUpdate` — Update a comment.
- `messageCreate` — Add a message to a conversation.
- `messageDelete` — Remove a message from a conversation.
- `messageGetAll` — Get all conversation messages.
- `messageGet` — Get a conversation message.
- `messageUpdate` — Update a message in a conversation.
- `threadCreate` — Add a thread.
- `threadDelete` — Remove a thread.
- `threadGetAll` — Get all threads.
- `threadGet` — Get a thread.
- `threadUpdate` — Update a thread.
