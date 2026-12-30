# @pikku/addon-vonage

Send SMS messages via the Vonage (Nexmo) API.

## Use it

```bash
bun add @pikku/addon-vonage
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'vonage', package: '@pikku/addon-vonage' })
```

## Variables

- `VONAGE_BASE_URL` — The base URL for the Vonage API.

## Credentials

Each user connects their own.

- `vonage` — Send SMS messages via the Vonage (Nexmo) API.

## Functions

- `smsSend` — Send an SMS message.
