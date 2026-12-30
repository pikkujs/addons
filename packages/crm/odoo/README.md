# @pikku/addon-odoo

Odoo ERP via JSON-RPC.

## Use it

```bash
bun add @pikku/addon-odoo
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'odoo', package: '@pikku/addon-odoo' })
```

## Variables

- `ODOO_BASE_URL` — The base URL for the Odoo API.

## Credentials

Each user connects their own.

- `odoo` — Odoo ERP via JSON-RPC.

## Functions

- `activityCreate` — Create activity.
- `activityDelete` — Delete activity.
- `activityGetAll` — GetAll activity.
- `activityGet` — Get activity.
- `activityUpdate` — Update activity.
- `contactCreate` — Create contact.
- `contactDelete` — Delete contact.
- `contactGetAll` — GetAll contact.
- `contactGet` — Get contact.
- `contactUpdate` — Update contact.
- `customCreate` — Create custom.
- `customDelete` — Delete custom.
- `customGetAll` — GetAll custom.
- `customGet` — Get custom.
- `customUpdate` — Update custom.
- `noteCreate` — Create note.
- `noteDelete` — Delete note.
- `noteGetAll` — GetAll note.
- `noteGet` — Get note.
- `noteUpdate` — Update note.
- `opportunityCreate` — Create opportunity.
- `opportunityDelete` — Delete opportunity.
- `opportunityGetAll` — GetAll opportunity.
- `opportunityGet` — Get opportunity.
- `opportunityUpdate` — Update opportunity.
