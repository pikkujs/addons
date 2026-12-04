import { z } from 'zod'
import { defineCredential } from '@pikku/core/credential'

export const googleCloudNaturalLanguageTokenSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string().optional(),
})

defineCredential({
  name: 'googleCloudNaturalLanguage',
  displayName: 'Google Cloud Natural Language',
  description:
    'Connects a Google account so this app can use Google Cloud Natural Language. Needs an OAuth client ID and secret from a Google Cloud project.',
  docsUrl: 'https://console.cloud.google.com/apis/credentials',
  type: 'wire',
  schema: googleCloudNaturalLanguageTokenSchema,
  oauth2: {
    appCredentialSecretId: 'GOOGLE_CLOUD_NATURAL_LANGUAGE_OAUTH_APP',
    tokenSecretId: 'GOOGLE_CLOUD_NATURAL_LANGUAGE_OAUTH_TOKENS',
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: ['read', 'write'],
  },
})
