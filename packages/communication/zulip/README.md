# @pikku/addon-zulip

Consume the Zulip chat API.

## Use it

```bash
bun add @pikku/addon-zulip
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'zulip', package: '@pikku/addon-zulip' })
```

## Variables

- `ZULIP_BASE_URL` — The base URL for the Zulip API.

## Credentials

Each user connects their own.

- `zulip` — Consume the Zulip chat API.

## Functions

- `messageDelete` — Delete a message.
- `messageGet` — Get a message.
- `messageSendPrivate` — Send a private message.
- `messageSendStream` — Send a stream message.
- `messageUpdate` — Update a message.
- `messageUploadFile` — Upload a file.
- `streamCreate` — Create a stream.
- `streamDelete` — Delete a stream.
- `streamGetAll` — Get all streams.
- `streamGetSubscribed` — Get subscribed streams.
- `streamUpdate` — Update a stream.
- `userCreate` — Create a user.
- `userDeactivate` — Deactivate a user.
- `userGetAll` — Get all users.
- `userGet` — Get a user.
- `userUpdate` — Update a user.
