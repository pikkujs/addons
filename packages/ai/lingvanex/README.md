# @pikku/addon-lingvanex

Consume the LingvaNex translation API.

## Use it

```bash
bun add @pikku/addon-lingvanex
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'lingvanex', package: '@pikku/addon-lingvanex' })
```

## Variables

- `LINGVANEX_BASE_URL` — The base URL for the LingvaNex API.

## Credentials

Each user connects their own.

- `lingvanex` — Consume the LingvaNex translation API.

## Functions

- `translate` — Translate text.
