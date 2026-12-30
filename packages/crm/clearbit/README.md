# @pikku/addon-clearbit

Consume the Clearbit API for company and person enrichment.

## Use it

```bash
bun add @pikku/addon-clearbit
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'clearbit', package: '@pikku/addon-clearbit' })
```

## Variables

- `CLEARBIT_BASE_URL` — The base URL for the Clearbit API.

## Credentials

Each user connects their own.

- `clearbit` — Consume the Clearbit API for company and person enrichment.

## Functions

- `companyAutocomplete` — Autocomplete a company.
- `companyEnrich` — Enrich a company.
- `personEnrich` — Enrich a person.
