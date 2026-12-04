import { z } from 'zod'
import { defineCredential } from '@pikku/core/credential'

defineCredential({
  name: 'googleCloudStorageOAuth',
  displayName: 'Google Cloud Storage',
  description:
    'Connects a Google account so this app can use Google Cloud Storage. Needs an OAuth client ID and secret from a Google Cloud project.',
  docsUrl: 'https://console.cloud.google.com/apis/credentials',
  type: 'singleton',
  schema: z.object({
    accessToken: z.string(),
    refreshToken: z.string().optional(),
    expiresAt: z.number().optional(),
    tokenType: z.string(),
    scope: z.string().optional(),
  }),
  oauth2: {
    appCredentialSecretId: 'GOOGLE_CLOUD_STORAGE_APP_CREDENTIALS',
    tokenSecretId: 'GOOGLE_CLOUD_STORAGE_TOKENS',
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: ['https://www.googleapis.com/auth/devstorage.full_control'],
    additionalParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  },
})
