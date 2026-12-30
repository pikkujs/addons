# @pikku/addon-email-send

Send emails via SMTP.

## Send the app's email with it

The app's `messaging.email` sends through your SMTP server, with no code:

```bash
pikku dev --platform-services @pikku/addon-email-send/platform-services
pikku deploy plan --platformServices @pikku/addon-email-send/platform-services
```

| Variable | What it is |
| --- | --- |
| `SMTP_HOST` | The server |
| `SMTP_PORT` | Defaults to 587. On 465 the connection uses TLS from the start |
| `SMTP_USER`, `SMTP_PASSWORD` | The login, when the server needs one |
| `EMAIL_FROM` | The sender of an email that names none, such as `App <app@example.com>` |

Without `SMTP_HOST` the app keeps the email service it has. Attachments and inline images are sent too.

## Functions

- `emailSend` — send a plain text email
- `emailSendHtml` — send an HTML email

## Secrets

`EMAIL_SEND_CREDENTIALS` — fields: host, port, user, password, secure

## Dependencies

- nodemailer
