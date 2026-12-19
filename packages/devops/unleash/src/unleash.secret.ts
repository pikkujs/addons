import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const unleashSecretsSchema = z.object({
  url: z.string().describe('Unleash API origin, e.g. https://unleash.example.com'),
  token: z
    .string()
    .describe('A client API token. Never an admin token: this only ever reads.'),
  appName: z
    .string()
    .optional()
    .describe('Application name Unleash records the fetch against'),
})

export type UnleashSecrets = z.infer<typeof unleashSecretsSchema>

defineSecret({
  name: 'unleash',
  displayName: 'Unleash',
  description:
    'The address of your Unleash server and a client API token. Lets this app read your feature flags.',
  docsUrl: 'https://docs.getunleash.io/reference/api-tokens-and-client-keys',
  secretId: 'UNLEASH_CREDENTIALS',
  schema: unleashSecretsSchema,
})
