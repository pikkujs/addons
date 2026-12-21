import { z } from 'zod'

export const Id = z.string().min(1).max(64)

export const Language = z
  .string()
  .max(35)
  .regex(/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/, 'A lower-case language tag, e.g. en or pt-br')

export const Slug = z.string().min(1).max(200).describe('Lower-case letters and digits, in words joined by single hyphens')

export const Tag = z.string().regex(/\S/, 'Required').max(50)

export const DisplayName = z.string().regex(/\S/, 'Required').max(100)

export const Offset = z.number().int().min(0).max(100_000).optional().describe('Items to skip. Defaults to 0')

export const limit = (max: number, fallback: number) =>
  z.number().int().min(1).max(max).optional().describe(`Page size. Defaults to ${fallback}`)

export const Page = {
  total: z.number().describe('How many items match, across all pages'),
  limit: z.number(),
  offset: z.number(),
}

export const IdInput = z.object({ id: Id })

export const DeletedOutput = z.object({ deleted: z.boolean() })
