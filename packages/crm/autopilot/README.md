# @pikku/addon-autopilot

Consume the Autopilot marketing automation API.

## Use it

```bash
bun add @pikku/addon-autopilot
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'autopilot', package: '@pikku/addon-autopilot' })
```

## Variables

- `AUTOPILOT_BASE_URL` — The base URL for the Autopilot API.

## Credentials

Each user connects their own.

- `autopilot` — Consume the Autopilot marketing automation API.

## Functions

- `contactDelete` — Delete a contact.
- `contactGetAll` — Get all contacts.
- `contactGet` — Get a contact.
- `contactJourneyAdd` — Add a contact to a journey.
- `contactListAdd` — Add a contact to a list.
- `contactListExist` — Check if a contact is in a list.
- `contactListGetAll` — Get all contacts in a list.
- `contactListRemove` — Remove a contact from a list.
- `contactUpsert` — Create or update a contact.
- `listCreate` — Create a list.
- `listGetAll` — Get all lists.
