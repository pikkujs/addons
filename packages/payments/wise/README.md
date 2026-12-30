# @pikku/addon-wise

Consume the Wise (TransferWise) payments API.

## Use it

```bash
bun add @pikku/addon-wise
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'wise', package: '@pikku/addon-wise' })
```

## Variables

- `WISE_BASE_URL` — The base URL for the Wise API.

## Credentials

Each user connects their own.

- `wise` — Consume the Wise (TransferWise) payments API.

## Shared credentials

Connected once for the whole app.

- `wiseWebhookSecret` — Wise's webhook signing public key, as PEM.

## Functions

- `accountGetBalances` — Get account balances.
- `accountGetCurrencies` — Get available currencies.
- `accountGetStatement` — Get account statement.
- `exchangeRateGet` — Get exchange rates.
- `profileGetAll` — List profiles.
- `profileGet` — Get profile by id.
- `quoteCreate` — Create a quote.
- `quoteGet` — Get quote by id.
- `recipientGetAll` — List recipient accounts.
- `transferCreate` — Create a transfer.
- `transferDelete` — Cancel a transfer.
- `transferExecute` — Fund a transfer.
- `transferGetAll` — List transfers.
- `transferGet` — Get transfer by id.
- `wiseWebhookReceive` — Read a Wise webhook into trigger events.
