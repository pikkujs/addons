import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'
import { defineCredential } from '@pikku/core/credential'

export const stripeSecretsSchema = z.string().describe('Stripe restricted key (rk_) or secret key (sk_)')

export type StripeSecrets = z.infer<typeof stripeSecretsSchema>

defineSecret({
  name: 'secret_key',
  displayName: 'Stripe Secret Key',
  description: 'Stripe API key: a restricted key (starts with rk_) limited to what this app uses, or a secret key (starts with sk_). Lets this app create payments and read your Stripe account.',
  docsUrl: 'https://dashboard.stripe.com/apikeys',
  secretId: 'STRIPE_SECRET_KEY',
  schema: stripeSecretsSchema,
})

export const stripeWebhookSecretSchema = z.string().describe('Stripe webhook signing secret (starts with whsec_)')

export type StripeWebhookSecret = z.infer<typeof stripeWebhookSecretSchema>

defineCredential({
  name: 'stripeWebhookSecret',
  displayName: 'Stripe Webhook Signing Secret',
  description: 'Stripe webhook signing secret (starts with whsec_). Lets this app check that a webhook really came from Stripe.',
  docsUrl: 'https://dashboard.stripe.com/webhooks',
  type: 'singleton',
  schema: stripeWebhookSecretSchema,
})
