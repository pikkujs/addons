# @pikku/addon-microsoft-sql

microsoftsql addon.

## Use it

```bash
bun add @pikku/addon-microsoft-sql
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'microsoft-sql', package: '@pikku/addon-microsoft-sql' })
```

## Variables

- `MICROSOFT_SQL_BASE_URL` — The base URL for the microsoftsql API.

## Credentials

Each user connects their own.

- `microsoftSql` — microsoftsql addon.

## Functions

- `deleteRows` — Delete rows.
- `executeQuery` — Execute query.
- `insert` — Insert.
- `update` — Update.
