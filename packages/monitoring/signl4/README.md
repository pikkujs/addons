# @pikku/addon-signl4

Send and resolve SIGNL4 alerts.

## Use it

```bash
bun add @pikku/addon-signl4
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'signl4', package: '@pikku/addon-signl4' })
```

## Variables

- `SIGNL4_BASE_URL` — The base URL for the SIGNL4 API.

## Credentials

Each user connects their own.

- `signl4` — Send and resolve SIGNL4 alerts.

## Functions

- `alertResolve` — Resolve an alert.
- `alertSend` — Send an alert.
