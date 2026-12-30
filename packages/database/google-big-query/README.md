# @pikku/addon-google-big-query

Google BigQuery integration for Pikku.

## Use it

```bash
bun add @pikku/addon-google-big-query
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-big-query', package: '@pikku/addon-google-big-query' })
```

## Secrets

- `GOOGLE_BIG_QUERY_OAUTH_APP` — OAuth2 app client id and secret for Google BigQuery. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_BIG_QUERY_BASE_URL` — The base URL for the Google BigQuery API.

## Credentials

Each user connects their own.

- `googleBigQuery` — Connects a Google account so this app can use Google BigQuery. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `executeQuery` — Execute a SQL query.
- `insert` — Insert rows in a table.
