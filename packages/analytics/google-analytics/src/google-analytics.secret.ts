import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'
import { defineCredential } from '@pikku/core/credential'

export const googleAnalyticsSecretsSchema = z.object({
  measurementId: z.string().describe('GA4 Measurement ID (e.g., G-XXXXXXXXXX)'),
  apiSecret: z.string().describe('Measurement Protocol API secret'),
})

export type GoogleAnalyticsSecrets = z.infer<typeof googleAnalyticsSecretsSchema>

export const googleAnalyticsOAuthSchema = z.object({
  accessToken: z.string().describe('Google OAuth2 access token'),
  refreshToken: z.string().describe('Google OAuth2 refresh token'),
})

export type GoogleAnalyticsOAuthTokens = z.infer<typeof googleAnalyticsOAuthSchema>

defineSecret({
  name: 'googleAnalytics',
  displayName: 'Google Analytics 4 Measurement Protocol',
  description: 'Your GA4 Measurement ID (like G-XXXXXXXXXX) and its Measurement Protocol API secret. Let this app send events to Google Analytics.',
  docsUrl: 'https://analytics.google.com/analytics/web/#/admin',
  secretId: 'GOOGLE_ANALYTICS_CREDENTIALS',
  schema: googleAnalyticsSecretsSchema,
})

defineCredential({
  name: 'googleAnalyticsOAuth',
  displayName: 'Google Analytics 4 Reporting',
  description:
    'Connects a Google account so this app can use Google Analytics 4 Reporting. Needs an OAuth client ID and secret from a Google Cloud project.',
  docsUrl: 'https://console.cloud.google.com/apis/credentials',
  type: 'singleton',
  schema: googleAnalyticsOAuthSchema,
  oauth2: {
    appCredentialSecretId: 'GOOGLE_ANALYTICS_APP_CREDENTIALS',
    tokenSecretId: 'GOOGLE_ANALYTICS_TOKENS',
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: [
      'https://www.googleapis.com/auth/analytics.readonly',
    ],
    additionalParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  },
})
