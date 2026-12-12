import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const resendSecretsSchema = z.object({
  apiKey: z.string().describe('Resend API key'),
  // Add other secret fields as needed
})

export type ResendSecrets = z.infer<typeof resendSecretsSchema>

defineSecret({
  name: 'resend',
  displayName: 'Resend API',
  description: 'Resend API key (starts with re_). Lets this app send email through your Resend account.',
  docsUrl: 'https://resend.com/api-keys',
  secretId: 'RESEND_CREDENTIALS',
  schema: resendSecretsSchema,
})
