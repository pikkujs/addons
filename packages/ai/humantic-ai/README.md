# @pikku/addon-humantic-ai

Consume the Humantic AI personality API.

## Use it

```bash
bun add @pikku/addon-humantic-ai
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'humantic-ai', package: '@pikku/addon-humantic-ai' })
```

## Variables

- `HUMANTIC_AI_BASE_URL` — The base URL for the Humantic AI API.

## Credentials

Each user connects their own.

- `humanticAi` — Consume the Humantic AI personality API.

## Functions

- `profileCreate` — Create a profile.
- `profileGet` — Retrieve a profile.
- `profileUpdate` — Update a profile.
