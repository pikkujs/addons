# @pikku/addon-keap

Consume the Keap (Infusionsoft) CRM API.

## Use it

```bash
bun add @pikku/addon-keap
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'keap', package: '@pikku/addon-keap' })
```

## Secrets

- `KEAP_OAUTH_APP` — OAuth2 app client id and secret for Keap.

## Variables

- `KEAP_BASE_URL` — The base URL for the Keap API.

## Credentials

Each user connects their own.

- `keap` — Consume the Keap (Infusionsoft) CRM API.

## Functions

- `companyCreate` — Create a company.
- `companyGetAll` — List companies.
- `contactDelete` — Delete a contact.
- `contactGetAll` — List contacts.
- `contactGet` — Get a contact.
- `contactTagCreate` — Apply tags to a contact.
- `contactTagDelete` — Remove tags from a contact.
- `contactTagGetAll` — List tags applied to a contact.
- `contactUpsert` — Create or update a contact.
- `emailCreateRecord` — Create an email record.
- `emailDeleteRecord` — Delete an email record.
- `emailGetAll` — List emails.
- `emailSend` — Send an email.
- `fileDelete` — Delete a file.
- `fileGetAll` — List files.
- `fileUpload` — Upload a file.
- `noteCreate` — Create a note.
- `noteDelete` — Delete a note.
- `noteGetAll` — List notes.
- `noteGet` — Get a note.
- `noteUpdate` — Update a note.
- `orderCreate` — Create an order.
- `orderDelete` — Delete an order.
- `orderGetAll` — List orders.
- `orderGet` — Get an order.
- `productCreate` — Create a product.
- `productDelete` — Delete a product.
- `productGetAll` — List products.
- `productGet` — Get a product.
