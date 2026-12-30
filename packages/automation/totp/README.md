# @pikku/addon-totp

TOTP addon.

## Use it

```bash
bun add @pikku/addon-totp
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'totp', package: '@pikku/addon-totp' })
```

## Variables

- `TOTP_BASE_URL` — The base URL for the TOTP API.

## Credentials

Each user connects their own.

- `totp` — TOTP addon.

## Functions

- `totpGenerate` — Totp generate.
