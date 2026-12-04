import { z } from 'zod'
import { defineCredential } from '@pikku/core/credential'

export const googleContactsTokenSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string().optional(),
})

defineCredential({
  name: 'googleContacts',
  displayName: 'Google Contacts',
  description:
    'Connects a Google account so this app can use Google Contacts. Needs an OAuth client ID and secret from a Google Cloud project.',
  docsUrl: 'https://console.cloud.google.com/apis/credentials',
  type: 'wire',
  schema: googleContactsTokenSchema,
  oauth2: {
    appCredentialSecretId: 'GOOGLE_CONTACTS_OAUTH_APP',
    tokenSecretId: 'GOOGLE_CONTACTS_OAUTH_TOKENS',
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: ['read', 'write'],
  },
})
