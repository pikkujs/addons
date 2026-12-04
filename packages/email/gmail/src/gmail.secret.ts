import { defineCredential } from '@pikku/core/credential'
import { z } from 'zod'

defineCredential({
  name: 'gmailOAuth',
  displayName: 'Gmail',
  description:
    'Connects a Google account so this app can use Gmail. Needs an OAuth client ID and secret from a Google Cloud project.',
  docsUrl: 'https://console.cloud.google.com/apis/credentials',
  type: 'singleton',
  schema: z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
  }),
  oauth2: {
    appCredentialSecretId: 'GMAIL_APP_CREDENTIALS',
    tokenSecretId: 'GMAIL_TOKENS',
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: [
      'https://mail.google.com/',
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/gmail.compose',
      'https://www.googleapis.com/auth/gmail.labels',
    ],
    additionalParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  },
})
