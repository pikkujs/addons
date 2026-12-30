# @pikku/addon-strapi

Consume the Strapi headless CMS API.

## Use it

```bash
bun add @pikku/addon-strapi
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'strapi', package: '@pikku/addon-strapi' })
```

## Variables

- `STRAPI_BASE_URL` — The base URL for the Strapi API.

## Credentials

Each user connects their own.

- `strapi` — Consume the Strapi headless CMS API.

## Shared credentials

Connected once for the whole app.

- `strapiWebhookSecret` — The value of the Authorization header set on the Strapi webhook.

## Functions

- `entryCreate` — Create an entry.
- `entryDelete` — Delete an entry.
- `entryGetAll` — Get many entries.
- `entryGet` — Get an entry.
- `entryUpdate` — Update an entry.
- `strapiWebhookReceive` — Read a Strapi webhook into trigger events.
