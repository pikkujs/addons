# @pikku/addon-mocean

mocean addon.

## Use it

```bash
bun add @pikku/addon-mocean
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mocean', package: '@pikku/addon-mocean' })
```

## Variables

- `MOCEAN_BASE_URL` — The base URL for the mocean API.

## Credentials

Each user connects their own.

- `mocean` — mocean addon.

## Functions

- `smsSend` — Sms send.
- `voiceSend` — Voice send.
