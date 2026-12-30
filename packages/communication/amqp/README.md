# @pikku/addon-amqp

AMQP sender integration for Pikku.

## Use it

```bash
bun add @pikku/addon-amqp
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'amqp', package: '@pikku/addon-amqp' })
```

## Variables

- `AMQP_BASE_URL` — The base URL for the AMQP API.

## Credentials

Each user connects their own.

- `amqp` — AMQP sender integration for Pikku.

## Functions

- `sendMessage` — Send a raw message via AMQP.
