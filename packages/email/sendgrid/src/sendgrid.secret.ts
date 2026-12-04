import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const sendgridSecretsSchema = z.string().describe('SendGrid API key')

export type SendgridSecrets = z.infer<typeof sendgridSecretsSchema>

defineSecret({
  name: 'api_key',
  displayName: 'SendGrid API Key',
  description: 'SendGrid API key (starts with SG.). Lets this app send email through your SendGrid account.',
  docsUrl: 'https://app.sendgrid.com/settings/api_keys',
  secretId: 'SENDGRID_API_KEY',
  schema: sendgridSecretsSchema,
})
