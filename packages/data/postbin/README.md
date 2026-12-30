# @pikku/addon-postbin

Consume the PostBin API.

## Use it

```bash
bun add @pikku/addon-postbin
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'postbin', package: '@pikku/addon-postbin' })
```

## Variables

- `POSTBIN_BASE_URL` — The base URL for the PostBin API.

## Credentials

Each user connects their own.

- `postbin` — Consume the PostBin API.

## Functions

- `binCreate` — Create a bin.
- `binDelete` — Delete a bin.
- `binGet` — Get a bin.
- `requestGet` — Get a request.
- `requestSend` — Send a test request to the bin.
- `requestShift` — Remove the first request from a bin.
