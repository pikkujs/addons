# @pikku/addon-automizy

Automizy email marketing — contacts and smart lists.

## Use it

```bash
bun add @pikku/addon-automizy
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'automizy', package: '@pikku/addon-automizy' })
```

## Variables

- `AUTOMIZY_BASE_URL` — The base URL for the Automizy API.

## Credentials

Each user connects their own.

- `automizy` — Automizy email marketing — contacts and smart lists.

## Functions

- `contactCreate` — Create a contact in a list.
- `contactDelete` — Delete a contact.
- `contactGetAll` — Get all contacts in a list.
- `contactGet` — Get a contact.
- `contactUpdate` — Update a contact in a list.
- `listCreate` — Create a list.
- `listDelete` — Delete a list.
- `listGetAll` — Get all lists.
- `listGet` — Get a list.
- `listUpdate` — Update a list.
