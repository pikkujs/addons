# @pikku/addon-mandrill

Send transactional emails via Mandrill (Mailchimp Transactional).

## Send the app's email with it

The app's `messaging.email` sends through Mandrill, with no code:

```bash
pikku dev --platform-services @pikku/addon-mandrill/platform-services
pikku deploy plan --platformServices @pikku/addon-mandrill/platform-services
```

| Variable | What it is |
| --- | --- |
| `MANDRILL_API_KEY` | Your Mandrill API key |
| `EMAIL_FROM` | The sender of an email that names none, such as `App <app@example.com>` |

Without `MANDRILL_API_KEY` the app keeps the email service it has. Attachments and inline images are sent too.

## Functions

- `mandrillMessageSend` — send an email message
- `mandrillMessageSendTemplate` — send an email using a template

## Secrets

`MANDRILL_API_KEY` — Mandrill API key (string)

## Dependencies

No additional runtime dependencies.
