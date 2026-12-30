# @pikku/addon-mailchimp

Consume the Mailchimp Marketing API.

## Use it

```bash
bun add @pikku/addon-mailchimp
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mailchimp', package: '@pikku/addon-mailchimp' })
```

## Variables

- `MAILCHIMP_BASE_URL` — The base URL for the Mailchimp API.

## Credentials

Each user connects their own.

- `mailchimp` — Consume the Mailchimp Marketing API.

## Shared credentials

Connected once for the whole app.

- `mailchimpWebhookSecret` — A token of your choosing, added to the webhook URL as ?token=.

## Functions

- `campaignDelete` — Delete a campaign.
- `campaignGetAll` — Get many campaigns.
- `campaignGet` — Get a campaign.
- `campaignReplicate` — Replicate a campaign.
- `campaignResend` — Resend a campaign to non-openers.
- `campaignSend` — Send a campaign.
- `listGroupGetAll` — Get many groups in an interest category.
- `mailchimpWebhookReceive` — Read a Mailchimp webhook into trigger events.
- `memberCreate` — Create a new member on a list.
- `memberDelete` — Delete a member on a list.
- `memberGetAll` — Get many members on a list.
- `memberGet` — Get a member on a list.
- `memberTagCreate` — Add tags to a list member.
- `memberTagDelete` — Remove tags from a list member.
- `memberUpdate` — Update a member on a list.
