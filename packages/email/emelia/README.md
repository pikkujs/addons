# @pikku/addon-emelia

Consume the Emelia cold email API.

## Use it

```bash
bun add @pikku/addon-emelia
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'emelia', package: '@pikku/addon-emelia' })
```

## Variables

- `EMELIA_BASE_URL` — The base URL for the Emelia API.

## Credentials

Each user connects their own.

- `emelia` — Consume the Emelia cold email API.

## Functions

- `campaignAddContact` — Add a contact to a campaign.
- `campaignCreate` — Create a campaign.
- `campaignDuplicate` — Duplicate a campaign.
- `campaignGetAll` — Get many campaigns.
- `campaignGet` — Get a campaign.
- `campaignPause` — Pause a campaign.
- `campaignStart` — Start a campaign.
- `contactListAdd` — Add a contact to a contact list.
- `contactListGetAll` — Get many contact lists.
