import { defineSecret } from '#pikku/addon/secrets'
import { z } from 'zod'

export const HmacSecretSchema = z.string().min(32)

defineSecret({
  name: 'altchaHmacSecret',
  displayName: 'ALTCHA signature secret',
  description: 'Signs each challenge so its parameters cannot be altered. A random value you make up, at least 32 characters',
  docsUrl: 'https://altcha.org/docs/v2/server-integration/',
  secretId: 'ALTCHA_HMAC_SECRET',
  schema: HmacSecretSchema,
})

defineSecret({
  name: 'altchaHmacKeySecret',
  displayName: 'ALTCHA key secret',
  description: 'Signs each derived key so verification skips the re-derivation. A second random value, at least 32 characters',
  docsUrl: 'https://altcha.org/docs/v2/server-integration/',
  secretId: 'ALTCHA_HMAC_KEY_SECRET',
  schema: HmacSecretSchema,
})
