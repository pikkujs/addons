import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const mistralSecretsSchema = z.string().describe('Mistral API key')

export type MistralSecrets = z.infer<typeof mistralSecretsSchema>

defineSecret({
  name: 'api_key',
  displayName: 'Mistral API Key',
  description:
    'Your Mistral API key. Lets this app run OCR, embeddings and speech-to-text on your Mistral account, which is billed for the usage.',
  docsUrl: 'https://console.mistral.ai/api-keys',
  secretId: 'MISTRAL_API_KEY',
  schema: mistralSecretsSchema,
})
