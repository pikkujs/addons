# @pikku/addon-egoi

Consume the E-goi marketing API (contacts).

## Use it

```bash
bun add @pikku/addon-egoi
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'egoi', package: '@pikku/addon-egoi' })
```

## Variables

- `EGOI_BASE_URL` — The base URL for the E-goi API.

## Credentials

Each user connects their own.

- `egoi` — Consume the E-goi marketing API (contacts).

## Functions

- `contactCreate` — Create a contact.
- `contactGetAll` — Get many contacts.
- `contactGet` — Get a contact.
- `contactUpdate` — Update a contact.
