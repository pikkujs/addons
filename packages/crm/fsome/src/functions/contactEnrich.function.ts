import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { EnrichOutput } from '../fsome.types.js'

export const ContactEnrichInput = z.object({
  email: z.string().optional().describe('Work email'),
  linkedin_url: z.string().optional().describe('LinkedIn profile URL'),
  name: z.string().optional().describe('Full name, together with domain'),
  domain: z.string().optional().describe('Company website domain, together with name'),
})

export const contactEnrich = pikkuSessionlessFunc({
  description: 'Look one person up. One FSOME credit when found.',
  input: ContactEnrichInput,
  output: EnrichOutput,
  func: async ({ fsome }, data) => fsome.enrich('contacts', data),
})
