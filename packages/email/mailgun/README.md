# @pikku/addon-mailgun

Send emails via Mailgun.

## Send the app's email with it

The app's `messaging.email` sends through Mailgun, with no code:

```bash
pikku dev --platform-services @pikku/addon-mailgun/platform-services
pikku deploy plan --platformServices @pikku/addon-mailgun/platform-services
```

| Variable | What it is |
| --- | --- |
| `MAILGUN_API_KEY` | Your Mailgun API key |
| `MAILGUN_DOMAIN` | Your sending domain. Required |
| `MAILGUN_API_DOMAIN` | `api.mailgun.net` (the default) or `api.eu.mailgun.net` |
| `EMAIL_FROM` | The sender of an email that names none, such as `App <app@example.com>` |

Without `MAILGUN_API_KEY` the app keeps the email service it has. Attachments and inline images are sent too.

## Functions

- `messageSend` — send an email message

## Secrets

`MAILGUN_CREDENTIALS` — fields: apiKey, apiDomain, emailDomain

## Dependencies

No additional runtime dependencies.
