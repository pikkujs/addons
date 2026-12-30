# @pikku/addon-lemlist

Consume the Lemlist cold email API.

## Use it

```bash
bun add @pikku/addon-lemlist
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'lemlist', package: '@pikku/addon-lemlist' })
```

## Variables

- `LEMLIST_BASE_URL` — The base URL for the Lemlist API.

## Credentials

Each user connects their own.

- `lemlist` — Consume the Lemlist cold email API.

## Functions

- `activityGetAll` — Get many activities.
- `campaignGetAll` — Get many campaigns.
- `campaignGetStats` — Get campaign stats.
- `enrichGet` — Fetch a previously completed enrichment.
- `enrichLead` — Enrich a lead using an email or LinkedIn URL.
- `enrichPerson` — Enrich a person using an email or LinkedIn URL.
- `leadCreate` — Add a lead to a campaign.
- `leadDelete` — Delete or unsubscribe a lead from a campaign.
- `leadGet` — Get a specific lead by email.
- `teamGetCredits` — Get team credits.
- `teamGet` — Get a team.
- `unsubscribeAdd` — Add an email to the unsubscribe list.
- `unsubscribeDelete` — Delete an email from the unsubscribe list.
- `unsubscribeGetAll` — Get many unsubscribed emails.
