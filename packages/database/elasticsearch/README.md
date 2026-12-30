# @pikku/addon-elasticsearch

Consume the Elasticsearch API.

## Use it

```bash
bun add @pikku/addon-elasticsearch
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'elasticsearch', package: '@pikku/addon-elasticsearch' })
```

## Variables

- `ELASTICSEARCH_BASE_URL` — The base URL for the Elasticsearch API.

## Credentials

Each user connects their own.

- `elasticsearch` — Consume the Elasticsearch API.

## Functions

- `documentCreate` — Create a document.
- `documentDelete` — Delete a document by id.
- `documentGetAll` — Search documents in an index.
- `documentGet` — Get a document by id.
- `documentUpdate` — Update a document by id.
- `indexCreate` — Create an index.
- `indexDelete` — Delete an index.
- `indexGetAll` — List all indices.
- `indexGet` — Get an index.
