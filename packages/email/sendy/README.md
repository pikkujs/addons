# @pikku/addon-sendy

Consume the Sendy email newsletter API.

## Use it

```bash
bun add @pikku/addon-sendy
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'sendy', package: '@pikku/addon-sendy' })
```

## Variables

- `SENDY_BASE_URL` — The base URL for the Sendy API.

## Credentials

Each user connects their own.

- `sendy` — Consume the Sendy email newsletter API.

## Functions

- `campaignCreate` — Create a campaign.
- `subscriberAdd` — Add a subscriber to a list.
- `subscriberCount` — Count subscribers in a list.
- `subscriberDelete` — Delete a subscriber from a list.
- `subscriberRemove` — Unsubscribe a user from a list.
- `subscriberStatus` — Get the status of a subscriber.
