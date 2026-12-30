# @pikku/addon-quickbase

Integrate with the Quick Base RESTful API.

## Use it

```bash
bun add @pikku/addon-quickbase
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'quickbase', package: '@pikku/addon-quickbase' })
```

## Variables

- `QUICKBASE_BASE_URL` — The base URL for the Quick Base API.

## Credentials

Each user connects their own.

- `quickbase` — Integrate with the Quick Base RESTful API.

## Functions

- `fieldGetAll` — Get all fields for a table.
- `fileDelete` — Delete a file.
- `fileDownload` — Download a file.
- `recordCreate` — Create records.
- `recordDelete` — Delete records.
- `recordGetAll` — Query records.
- `recordUpdate` — Update records.
- `recordUpsert` — Upsert records.
- `reportGet` — Get a report.
- `reportRun` — Run a report.
