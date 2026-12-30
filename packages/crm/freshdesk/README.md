# @pikku/addon-freshdesk

Freshdesk addon.

## Use it

```bash
bun add @pikku/addon-freshdesk
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'freshdesk', package: '@pikku/addon-freshdesk' })
```

## Variables

- `FRESHDESK_BASE_URL` — The base URL for the Freshdesk API.

## Credentials

Each user connects their own.

- `freshdesk` — Freshdesk addon.

## Shared credentials

Connected once for the whole app.

- `freshdeskWebhookSecret` — A token of your choosing, added to the automation webhook URL as ?token=.

## Functions

- `contactCreate` — ContactCreate.
- `contactDelete` — ContactDelete.
- `contactGetAll` — ContactGetAll.
- `contactGet` — ContactGet.
- `contactUpdate` — ContactUpdate.
- `freshdeskWebhookReceive` — Read a Freshdesk webhook into trigger events.
- `ticketCreate` — TicketCreate.
- `ticketDelete` — TicketDelete.
- `ticketGetAll` — TicketGetAll.
- `ticketGet` — TicketGet.
- `ticketUpdate` — TicketUpdate.
