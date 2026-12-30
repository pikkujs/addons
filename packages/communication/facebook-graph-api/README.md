# @pikku/addon-facebook-graph-api

Interact with Facebook using the Graph API.

## Use it

```bash
bun add @pikku/addon-facebook-graph-api
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'facebook-graph-api', package: '@pikku/addon-facebook-graph-api' })
```

## Variables

- `FACEBOOK_GRAPH_API_BASE_URL` — The base URL for the Facebook Graph API API.

## Credentials

Each user connects their own.

- `facebookGraphApi` — Interact with Facebook using the Graph API.

## Functions

- `graphDelete` — Delete a Graph API node or edge.
- `graphGet` — Read a Graph API node or edge.
- `graphPost` — Create or publish to a Graph API node or edge.
