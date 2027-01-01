import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { EnrichOutput } from '../fsome.types.js'

export const CompanyEnrichInput = z.object({
  domain: z.string().optional().describe('Website domain'),
  linkedin_url: z.string().optional().describe('LinkedIn company page'),
})

export const companyEnrich = pikkuSessionlessFunc({
  description: 'Look one company up. One FSOME credit when found.',
  input: CompanyEnrichInput,
  output: EnrichOutput,
  func: async ({ fsome }, data) => fsome.enrich('companies', data),
})
