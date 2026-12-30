# @pikku/addon-gotify

Gotify addon.

## Use it

```bash
bun add @pikku/addon-gotify
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'gotify', package: '@pikku/addon-gotify' })
```

## Variables

- `GOTIFY_BASE_URL` — The base URL for the Gotify API.

## Credentials

Each user connects their own.

- `gotify` — Gotify addon.

## Functions

- `messageCreate` — Create a message.
- `messageDelete` — Delete a message.
- `messageGetAll` — Get many messages.
