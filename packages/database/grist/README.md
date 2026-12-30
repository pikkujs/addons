# @pikku/addon-grist

Grist integration for Pikku.

## Use it

```bash
bun add @pikku/addon-grist
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'grist', package: '@pikku/addon-grist' })
```

## Variables

- `GRIST_BASE_URL` — The base URL for the Grist API.

## Credentials

Each user connects their own.

- `grist` — Grist integration for Pikku.

## Functions

- `_delete` — Delete rows from a table.
- `create` — Create rows in a table.
- `getAll` — Get many rows from a table.
- `update` — Update rows in a table.
