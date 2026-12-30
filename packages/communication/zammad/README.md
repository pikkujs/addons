# @pikku/addon-zammad

Consume the Zammad helpdesk API.

## Use it

```bash
bun add @pikku/addon-zammad
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'zammad', package: '@pikku/addon-zammad' })
```

## Variables

- `ZAMMAD_BASE_URL` — The base URL for the Zammad API.

## Credentials

Each user connects their own.

- `zammad` — Consume the Zammad helpdesk API.

## Shared credentials

Connected once for the whole app.

- `zammadWebhookSecret` — The webhook's HMAC signature token.

## Functions

- `groupCreate` — Create a group.
- `groupDelete` — Delete a group.
- `groupGetAll` — Get all groups.
- `groupGet` — Get a group.
- `groupUpdate` — Update a group.
- `organizationCreate` — Create an organization.
- `organizationDelete` — Delete an organization.
- `organizationGetAll` — Get all organizations.
- `organizationGet` — Get an organization.
- `organizationUpdate` — Update an organization.
- `ticketCreate` — Create a ticket.
- `ticketDelete` — Delete a ticket.
- `ticketGetAll` — Get all tickets.
- `ticketGet` — Get a ticket.
- `ticketUpdate` — Update a ticket.
- `userCreate` — Create a user.
- `userDelete` — Delete a user.
- `userGetAll` — Get all users.
- `userGetSelf` — Get the current user.
- `userGet` — Get a user.
- `userUpdate` — Update a user.
- `zammadWebhookReceive` — Read a Zammad webhook into trigger events.
