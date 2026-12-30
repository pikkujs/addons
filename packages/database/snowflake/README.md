# @pikku/addon-snowflake

Run SQL queries, insert and update rows in Snowflake.

## Use it

```bash
bun add @pikku/addon-snowflake
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'snowflake', package: '@pikku/addon-snowflake' })
```

## Variables

- `SNOWFLAKE_BASE_URL` — The base URL for the Snowflake API.

## Credentials

Each user connects their own.

- `snowflake` — Run SQL queries, insert and update rows in Snowflake.

## Functions

- `executeQuery` — Execute an SQL query.
- `insert` — Insert rows into a table.
- `update` — Update rows in a table.
