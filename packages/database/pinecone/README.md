# @pikku/addon-pinecone

Vector search over a Pinecone index — embed a query and retrieve the nearest matches.

## Use it

```bash
bun add @pikku/addon-pinecone
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'pinecone', package: '@pikku/addon-pinecone' })
```

## Secrets

- `PINECONE_API_KEY` — API key for Pinecone.

## Variables

- `PINECONE_HOST` — Pinecone index host (data-plane) URL.

## Functions

- `ingest` — Embed text chunks (via the aiEmbedding service) and upsert them into a Pinecone index.
- `query` — Embed a text query (via the aiEmbedding service) and search a Pinecone index in one call.
- `search` — Search a Pinecone index by a pre-computed embedding vector.
- `upsert` — Upsert embedding vectors into a Pinecone index.
