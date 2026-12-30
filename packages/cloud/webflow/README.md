# @pikku/addon-webflow

Consume the Webflow CMS API.

## Use it

```bash
bun add @pikku/addon-webflow
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'webflow', package: '@pikku/addon-webflow' })
```

## Variables

- `WEBFLOW_BASE_URL` — The base URL for the Webflow API.

## Credentials

Each user connects their own.

- `webflow` — Consume the Webflow CMS API.

## Shared credentials

Connected once for the whole app.

- `webflowWebhookSecret` — The site's webhook secret, or the app's client secret for OAuth apps.

## Functions

- `itemCreate` — Create a collection item.
- `itemDelete` — Delete a collection item.
- `itemGetAll` — List collection items.
- `itemGet` — Get a collection item.
- `itemUpdate` — Update a collection item.
- `webflowWebhookReceive` — Read a Webflow webhook into trigger events.
