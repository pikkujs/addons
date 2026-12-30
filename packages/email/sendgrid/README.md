# @pikku/addon-sendgrid

SendGrid email delivery and contact management.

## Send the app's email with it

The app's `messaging.email` sends through SendGrid, with no code:

```bash
pikku dev --platform-services @pikku/addon-sendgrid/platform-services
pikku deploy plan --platformServices @pikku/addon-sendgrid/platform-services
```

| Variable | What it is |
| --- | --- |
| `SENDGRID_API_KEY` | Your SendGrid API key |
| `EMAIL_FROM` | The sender of an email that names none, such as `App <app@example.com>` |

Without `SENDGRID_API_KEY` the app keeps the email service it has. Attachments and inline images are sent too.

## Functions

**Mail:** `mailSend`
**Lists:** `listCreate`, `listGet`, `listList`, `listUpdate`, `listDelete`
**Contacts:** `contactUpsert`, `contactGet`, `contactList`, `contactDelete`

## Secrets

`SENDGRID_API_KEY` — SendGrid API key (string)

## Dependencies

No additional runtime dependencies.
