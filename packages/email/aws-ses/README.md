# @pikku/addon-aws-ses

Send emails and manage templates via AWS SES.

## Use it

```bash
bun add @pikku/addon-aws-ses
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'aws-ses', package: '@pikku/addon-aws-ses' })
```

## Variables

- `AWS_SES_BASE_URL` — The base URL for the AWS SES API.

## Credentials

Each user connects their own.

- `awsSes` — Send emails and manage templates via AWS SES.

## Functions

- `customVerificationEmailCreate` — Create a custom verification email template.
- `customVerificationEmailDelete` — Delete a custom verification email template.
- `customVerificationEmailGetAll` — Get many custom verification email templates.
- `customVerificationEmailGet` — Get a custom verification email template.
- `customVerificationEmailSend` — Send a custom verification email.
- `customVerificationEmailUpdate` — Update a custom verification email template.
- `emailSendTemplate` — Send an email based on a template.
- `emailSend` — Send an email.
- `templateCreate` — Create a template.
- `templateDelete` — Delete a template.
- `templateGetAll` — Get many templates.
- `templateGet` — Get a template.
- `templateUpdate` — Update a template.
