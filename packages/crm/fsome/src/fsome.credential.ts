import { z } from 'zod'
import { defineCredential } from '@pikku/core/credential'

export const fsomeCredentialSchema = z.object({
  apiKey: z.string().describe('FSOME API key with the read and enrich scopes'),
})

defineCredential({
  name: 'fsome',
  displayName: 'FSOME',
  description: 'Search and enrich business contacts and companies with the FSOME Data API',
  type: 'wire',
  schema: fsomeCredentialSchema,
})
