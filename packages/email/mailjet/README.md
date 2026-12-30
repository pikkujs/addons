# @pikku/addon-mailjet

Send transactional email and SMS via the Mailjet API.

## Use it

```bash
bun add @pikku/addon-mailjet
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mailjet', package: '@pikku/addon-mailjet' })
```

## Variables

- `MAILJET_BASE_URL` — The base URL for the Mailjet API.

## Credentials

Each user connects their own.

- `mailjet` — Send transactional email and SMS via the Mailjet API.

## Shared credentials

Connected once for the whole app.

- `mailjetWebhookSecret` — A token of your choosing, added to the event URL as ?token=.

## Functions

- `emailSendTemplate` — Send an email template.
- `emailSend` — Send an email.
- `mailjetWebhookReceive` — Read a Mailjet webhook into trigger events.
- `smsSend` — Send an SMS.
