# @pikku/addon-mailer-lite

Consume the MailerLite email marketing API.

## Use it

```bash
bun add @pikku/addon-mailer-lite
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mailer-lite', package: '@pikku/addon-mailer-lite' })
```

## Variables

- `MAILER_LITE_BASE_URL` — The base URL for the MailerLite API.

## Credentials

Each user connects their own.

- `mailerLite` — Consume the MailerLite email marketing API.

## Shared credentials

Connected once for the whole app.

- `mailerLiteWebhookSecret` — The webhook's signing secret.

## Functions

- `groupCreate` — Create a group.
- `groupGetAll` — List groups.
- `mailerLiteWebhookReceive` — Read a MailerLite webhook into trigger events.
- `subscriberCreate` — Create or upsert a subscriber.
- `subscriberGetAll` — List subscribers.
- `subscriberGet` — Get a single subscriber.
- `subscriberUpdate` — Update a subscriber.
