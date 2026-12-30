# @pikku/addon-url-scan-io

urlscanio addon.

## Use it

```bash
bun add @pikku/addon-url-scan-io
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'url-scan-io', package: '@pikku/addon-url-scan-io' })
```

## Variables

- `URL_SCAN_IO_BASE_URL` — The base URL for the urlscanio API.

## Credentials

Each user connects their own.

- `urlScanIo` — urlscanio addon.

## Functions

- `scanGetAll` — Scan get all.
- `scanGet` — Scan get.
- `scanPerform` — Scan perform.
