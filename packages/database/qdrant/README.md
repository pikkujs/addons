# @pikku/addon-qdrant

Vector search over a Qdrant collection — embed a query and retrieve the nearest matches.

## Use it

```bash
bun add @pikku/addon-qdrant
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'qdrant', package: '@pikku/addon-qdrant' })
```

## Secrets

- `QDRANT_API_KEY` — API key for Qdrant Cloud.

## Variables

- `QDRANT_URL` — Qdrant server REST endpoint.

## Functions

- `ingest` — Embed text chunks (via the aiEmbedding service) and upsert them into a Qdrant collection.
- `query` — Embed a text query (via the aiEmbedding service) and search a Qdrant collection in one call.
- `search` — Search a Qdrant collection by a pre-computed embedding vector.
- `upsert` — Upsert embedding points into a Qdrant collection.
