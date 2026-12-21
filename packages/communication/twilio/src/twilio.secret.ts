import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const twilioSecretsSchema = z.object({
  accountSid: z.string().describe('Your Twilio Account SID'),
  authToken: z.string().describe('Your Twilio Auth Token'),
})

export type TwilioSecrets = z.infer<typeof twilioSecretsSchema>

defineSecret({
  name: 'secrets',
  displayName: 'Twilio Secrets',
  description: 'Your Twilio Account SID (starts with AC) and Auth Token. Let this app send messages and make calls from your Twilio account.',
  docsUrl: 'https://console.twilio.com/',
  secretId: 'TWILIO_CREDENTIALS',
  schema: twilioSecretsSchema,
})
