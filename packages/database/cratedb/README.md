# @pikku/addon-cratedb

Add and update data in CrateDB.

## Use it

```bash
bun add @pikku/addon-cratedb
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'cratedb', package: '@pikku/addon-cratedb' })
```

## Variables

- `CRATEDB_BASE_URL` — The base URL for the CrateDB API.

## Credentials

Each user connects their own.

- `cratedb` — Add and update data in CrateDB.

## Functions

- `executeQuery` — Execute a SQL query.
- `insert` — Insert rows into a table.
- `update` — Update rows in a table.
