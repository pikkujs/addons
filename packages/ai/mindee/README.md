# @pikku/addon-mindee

Mindee OCR document prediction API.

## Use it

```bash
bun add @pikku/addon-mindee
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mindee', package: '@pikku/addon-mindee' })
```

## Variables

- `MINDEE_BASE_URL` — The base URL for the Mindee API.

## Credentials

Each user connects their own.

- `mindee` — Mindee OCR document prediction API.

## Functions

- `invoicePredict` — Predict invoice data via OCR.
- `receiptPredict` — Predict receipt data via OCR.
