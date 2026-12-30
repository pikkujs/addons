# @pikku/addon-timescale-db

timescaledb addon.

## Use it

```bash
bun add @pikku/addon-timescale-db
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'timescale-db', package: '@pikku/addon-timescale-db' })
```

## Variables

- `TIMESCALE_DB_BASE_URL` — The base URL for the timescaledb API.

## Credentials

Each user connects their own.

- `timescaleDb` — timescaledb addon.

## Functions

- `executeQuery` — Execute query.
- `insert` — Insert.
- `update` — Update.
