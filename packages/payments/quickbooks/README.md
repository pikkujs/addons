# @pikku/addon-quickbooks

Consume the QuickBooks Online accounting API.

## Use it

```bash
bun add @pikku/addon-quickbooks
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'quickbooks', package: '@pikku/addon-quickbooks' })
```

## Secrets

- `QUICKBOOKS_OAUTH_APP` — OAuth2 app client id and secret for QuickBooks Online.

## Variables

- `QUICKBOOKS_BASE_URL` — The base URL for the QuickBooks Online API.

## Credentials

Each user connects their own.

- `quickbooks` — Consume the QuickBooks Online accounting API.

## Shared credentials

Connected once for the whole app.

- `quickbooksWebhookSecret` — The app's webhook verifier token.

## Functions

- `billCreate` — Bill create.
- `billGetAll` — Bill get all.
- `billGet` — Bill get.
- `billUpdate` — Bill update.
- `customerCreate` — Customer create.
- `customerGetAll` — Customer get all.
- `customerGet` — Customer get.
- `customerUpdate` — Customer update.
- `employeeCreate` — Employee create.
- `employeeGetAll` — Employee get all.
- `employeeGet` — Employee get.
- `employeeUpdate` — Employee update.
- `estimateCreate` — Estimate create.
- `estimateGetAll` — Estimate get all.
- `estimateGet` — Estimate get.
- `estimateUpdate` — Estimate update.
- `invoiceCreate` — Invoice create.
- `invoiceGetAll` — Invoice get all.
- `invoiceGet` — Invoice get.
- `invoiceUpdate` — Invoice update.
- `itemGetAll` — Item get all.
- `itemGet` — Item get.
- `paymentCreate` — Payment create.
- `paymentGetAll` — Payment get all.
- `paymentGet` — Payment get.
- `paymentUpdate` — Payment update.
- `quickbooksWebhookReceive` — Read a QuickBooks webhook into trigger events.
- `transactionGetReport` — Transaction get report.
- `vendorCreate` — Vendor create.
- `vendorGetAll` — Vendor get all.
- `vendorGet` — Vendor get.
- `vendorUpdate` — Vendor update.
