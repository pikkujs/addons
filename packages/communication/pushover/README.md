# @pikku/addon-pushover

Send push notifications via Pushover.

## Use it

```bash
bun add @pikku/addon-pushover
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'pushover', package: '@pikku/addon-pushover' })
```

## Variables

- `PUSHOVER_BASE_URL` — The base URL for the Pushover API.

## Credentials

Each user connects their own.

- `pushover` — Send push notifications via Pushover.

## Functions

- `messagePush` — Push a notification message.
