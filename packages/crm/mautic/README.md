# @pikku/addon-mautic

Consume the Mautic marketing automation API.

## Use it

```bash
bun add @pikku/addon-mautic
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mautic', package: '@pikku/addon-mautic' })
```

## Variables

- `MAUTIC_BASE_URL` — The base URL for the Mautic API.

## Credentials

Each user connects their own.

- `mautic` — Consume the Mautic marketing automation API.

## Functions

- `campaignContactAdd` — Add a contact to a campaign.
- `campaignContactRemove` — Remove a contact from a campaign.
- `companyContactAdd` — Add a contact to a company.
- `companyContactRemove` — Remove a contact from a company.
- `companyCreate` — Create a company.
- `companyDelete` — Delete a company.
- `companyGetAll` — List companies.
- `companyGet` — Get a company.
- `companyUpdate` — Update a company.
- `contactCreate` — Create a contact.
- `contactDelete` — Delete a contact.
- `contactEditContactPoint` — Add or subtract points for a contact.
- `contactEditDoNotContactList` — Edit the do-not-contact list for a contact.
- `contactGetAll` — List contacts.
- `contactGet` — Get a contact.
- `contactSegmentAdd` — Add a contact to a segment.
- `contactSegmentRemove` — Remove a contact from a segment.
- `contactSendEmail` — Send an email to a contact.
- `contactUpdate` — Update a contact.
- `segmentEmailSend` — Send an email to a segment.
