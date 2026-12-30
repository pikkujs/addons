# @pikku/addon-dropcontact

Find B2B emails and enrich contacts.

## Use it

```bash
bun add @pikku/addon-dropcontact
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'dropcontact', package: '@pikku/addon-dropcontact' })
```

## Variables

- `DROPCONTACT_BASE_URL` — The base URL for the Dropcontact API.

## Credentials

Each user connects their own.

- `dropcontact` — Find B2B emails and enrich contacts.

## Functions

- `contactEnrich` — Find B2B emails and enrich contacts.
- `contactFetchRequest` — Fetch the result of an enrichment request.
