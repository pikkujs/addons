# @pikku/addon-yourls

Yourls addon.

## Use it

```bash
bun add @pikku/addon-yourls
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'yourls', package: '@pikku/addon-yourls' })
```

## Variables

- `YOURLS_BASE_URL` — The base URL for the Yourls API.

## Credentials

Each user connects their own.

- `yourls` — Yourls addon.

## Functions

- `urlExpand` — Url expand.
- `urlShorten` — Url shorten.
- `urlStats` — Url stats.
