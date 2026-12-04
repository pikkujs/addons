import { z } from 'zod'
import { defineCredential } from '@pikku/core/credential'

export const githubTokenSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string().optional(),
})

defineCredential({
  name: 'github',
  displayName: 'GitHub',
  description: 'Connects a GitHub account so this app can work with its repositories, issues and pull requests.',
  docsUrl: 'https://github.com/settings/developers',
  type: 'wire',
  schema: githubTokenSchema,
  oauth2: {
    appCredentialSecretId: 'GITHUB_OAUTH_APP',
    tokenSecretId: 'GITHUB_OAUTH_TOKENS',
    // NOTE: GitHub OAuth Apps never issue refresh tokens (that is a GitHub
    // Apps feature), so `refreshToken` is always absent here. OAuth App
    // tokens do not expire, so no refresh is needed.
    authorizationUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scopes: [
      'repo',
      'read:org',
      'gist',
      'user',
      'workflow',
      'notifications',
      'project',
      'read:packages',
    ],
  },
})
