# @pikku/addon-peekalink

Peekalink addon.

## Use it

```bash
bun add @pikku/addon-peekalink
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'peekalink', package: '@pikku/addon-peekalink' })
```

## Variables

- `PEEKALINK_BASE_URL` — The base URL for the Peekalink API.

## Credentials

Each user connects their own.

- `peekalink` — Peekalink addon.

## Functions

- `isAvailable` — Is available.
- `preview` — Preview.
