# @pikku/addon-erpnext

Consume the ERPNext REST API.

## Use it

```bash
bun add @pikku/addon-erpnext
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'erpnext', package: '@pikku/addon-erpnext' })
```

## Variables

- `ERPNEXT_BASE_URL` — The base URL for the ERPNext API.

## Credentials

Each user connects their own.

- `erpnext` — Consume the ERPNext REST API.

## Functions

- `documentCreate` — Create a document of a DocType.
- `documentDelete` — Delete a document.
- `documentGetAll` — Get all documents of a DocType.
- `documentGet` — Get a single document.
- `documentUpdate` — Update a document.
