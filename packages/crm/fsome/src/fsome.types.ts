import { z } from 'zod'

export const SearchInput = z.object({
  filters: z
    .record(z.string(), z.json())
    .describe('At least one filter, for example {"levels":["vp"],"company_countries":["Germany"]}. All filters: https://fsome.com/api-docs'),
  limit: z.number().int().min(1).max(100).default(10).describe('Records to return. Each record costs one FSOME credit.'),
  cursor: z.string().optional().describe('next_cursor of the previous page'),
})

export const RecordSchema = z.record(z.string(), z.json())

export const SearchOutput = z.object({
  data: z.array(RecordSchema),
  has_more: z.boolean(),
  next_cursor: z.string().nullable(),
})

export const EnrichOutput = z.object({
  found: z.boolean(),
  record: RecordSchema.nullable(),
})

export type JsonRecord = z.infer<typeof RecordSchema>
export type SearchInputType = z.infer<typeof SearchInput>
export type SearchOutputType = z.infer<typeof SearchOutput>
export type EnrichOutputType = z.infer<typeof EnrichOutput>
