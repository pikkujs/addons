# @pikku/addon-resend

Email API for developers.

## Use it

```bash
bun add @pikku/addon-resend
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'resend', package: '@pikku/addon-resend' })
```

## Secrets

- `RESEND_CREDENTIALS` — Resend API key (starts with re_). Lets this app send email through your Resend account. [Where to get it](https://resend.com/api-keys).

## Credentials

Connected once for the whole app.

- `resendWebhookSecret` — The webhook's signing secret (whsec_...).

## Send the app's email with it

The app's `messaging.email` sends through Resend, with no code:

```bash
pikku dev --platform-services @pikku/addon-resend/platform-services
pikku deploy plan --platformServices @pikku/addon-resend/platform-services
```

| Variable | What it is |
| --- | --- |
| `RESEND_API_KEY` | Your Resend API key |
| `EMAIL_FROM` | The sender of an email that names none, such as `App <app@example.com>` |

Without `RESEND_API_KEY` the app keeps the email service it has. Attachments and inline images are sent too.

## Functions

- `resendSend` — Send an email via Resend.
- `resendWebhookReceive` — Read a Resend webhook into trigger events.
