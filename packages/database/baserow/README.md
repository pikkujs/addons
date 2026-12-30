# @pikku/addon-baserow

Consume the Baserow API.

## Use it

```bash
bun add @pikku/addon-baserow
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'baserow', package: '@pikku/addon-baserow' })
```

## Variables

- `BASEROW_BASE_URL` — The base URL for the Baserow API.

## Credentials

Each user connects their own.

- `baserow` — Consume the Baserow API.

## Shared credentials

Connected once for the whole app.

- `baserowWebhookSecret` — The value of a header added to the Baserow webhook as X-Webhook-Token.

## Functions

- `baserowWebhookReceive` — Read a Baserow webhook into trigger events.
- `rowBatchCreate` — Create up to 200 rows in one request.
- `rowBatchDelete` — Delete up to 200 rows in one request.
- `rowBatchUpdate` — Update up to 200 rows in one request.
- `rowCreate` — Create a row.
- `rowDelete` — Delete a row.
- `rowGetAll` — List rows in a table.
- `rowGet` — Retrieve a row.
- `rowUpdate` — Update a row.
