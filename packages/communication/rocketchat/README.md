# @pikku/addon-rocketchat

RocketChat integration for Pikku.

## Use it

```bash
bun add @pikku/addon-rocketchat
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'rocketchat', package: '@pikku/addon-rocketchat' })
```

## Variables

- `ROCKETCHAT_BASE_URL` — The base URL for the RocketChat API.

## Credentials

Each user connects their own.

- `rocketchat` — RocketChat integration for Pikku.

## Functions

- `chatPostMessage` — Post a message to a channel or direct message.
- `dmMessages` — Retrieve a list of direct messages.
- `subscriptionsGet` — Retrieve a list of subscriptions.
- `subscriptionsRead` — Mark a subscription as read.
