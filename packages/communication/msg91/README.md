# @pikku/addon-msg91

MSG91 addon.

## Use it

```bash
bun add @pikku/addon-msg91
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'msg91', package: '@pikku/addon-msg91' })
```

## Variables

- `MSG91_BASE_URL` — The base URL for the MSG91 API.

## Credentials

Each user connects their own.

- `msg91` — MSG91 addon.

## Functions

- `smsSend` — Sms send.
