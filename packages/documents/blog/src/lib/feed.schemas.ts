import { z } from 'zod'
import { Language, Tag, limit } from './schemas.js'

export const GetRssFeedInput = z.object({
  language: Language.optional(),
  tag: Tag.optional(),
  limit: limit(50, 20),
})

export const GetRssFeedOutput = z.object({
  contentType: z.string(),
  content: z.string().describe('The RSS 2.0 document'),
})
