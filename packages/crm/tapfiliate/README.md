# @pikku/addon-tapfiliate

Consume the Tapfiliate affiliate marketing API.

## Use it

```bash
bun add @pikku/addon-tapfiliate
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'tapfiliate', package: '@pikku/addon-tapfiliate' })
```

## Variables

- `TAPFILIATE_BASE_URL` — The base URL for the Tapfiliate API.

## Credentials

Each user connects their own.

- `tapfiliate` — Consume the Tapfiliate affiliate marketing API.

## Functions

- `affiliateCreate` — Create an affiliate.
- `affiliateDelete` — Delete an affiliate.
- `affiliateGetAll` — List affiliates.
- `affiliateGet` — Get an affiliate.
- `affiliateMetadataAdd` — Add affiliate metadata.
- `affiliateMetadataRemove` — Remove affiliate metadata.
- `affiliateMetadataUpdate` — Update affiliate metadata.
- `programAffiliateAdd` — Add an affiliate to a program.
- `programAffiliateApprove` — Approve an affiliate for a program.
- `programAffiliateDisapprove` — Disapprove an affiliate for a program.
- `programAffiliateGetAll` — List affiliates in a program.
- `programAffiliateGet` — Get an affiliate in a program.
