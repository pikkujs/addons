# @pikku/addon-uproc

uProc data tools API (email/phone/address/company data enrichment and validation).

## Use it

```bash
bun add @pikku/addon-uproc
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'uproc', package: '@pikku/addon-uproc' })
```

## Variables

- `UPROC_BASE_URL` — The base URL for the uProc API.

## Credentials

Each user connects their own.

- `uproc` — uProc data tools API (email/phone/address/company data enrichment and validation).

## Functions

- `perform` — Executes a uProc processor (tool). Set processor to the tool key and supply its parameters in params.
