# @pikku/addon-quest-db

questdb addon.

## Use it

```bash
bun add @pikku/addon-quest-db
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'quest-db', package: '@pikku/addon-quest-db' })
```

## Variables

- `QUEST_DB_BASE_URL` — The base URL for the questdb API.

## Credentials

Each user connects their own.

- `questDb` — questdb addon.

## Functions

- `executeQuery` — Execute query.
- `insert` — Insert.
