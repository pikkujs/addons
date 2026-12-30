# @pikku/addon-rabbitmq

rabbitmq addon.

## Use it

```bash
bun add @pikku/addon-rabbitmq
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'rabbitmq', package: '@pikku/addon-rabbitmq' })
```

## Variables

- `RABBITMQ_BASE_URL` — The base URL for the rabbitmq API.

## Credentials

Each user connects their own.

- `rabbitmq` — rabbitmq addon.

## Functions

- `deleteMessage` — Delete message.
- `sendMessage` — Send message.
