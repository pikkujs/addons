# @pikku/addon-agile-crm

Consume the Agile CRM API (contacts, companies, deals).

## Use it

```bash
bun add @pikku/addon-agile-crm
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'agile-crm', package: '@pikku/addon-agile-crm' })
```

## Variables

- `AGILE_CRM_BASE_URL` — The base URL for the Agile CRM API.

## Credentials

Each user connects their own.

- `agileCrm` — Consume the Agile CRM API (contacts, companies, deals).

## Functions

- `companyCreate` — Create a company.
- `companyDelete` — Delete a company.
- `companyGetAll` — Get many companies.
- `companyGet` — Get a company.
- `companyUpdate` — Update a company.
- `contactCreate` — Create a contact.
- `contactDelete` — Delete a contact.
- `contactGetAll` — Get many contacts.
- `contactGet` — Get a contact.
- `contactUpdate` — Update a contact.
- `dealCreate` — Create a deal.
- `dealDelete` — Delete a deal.
- `dealGetAll` — Get many deals.
- `dealGet` — Get a deal.
- `dealUpdate` — Update a deal.
