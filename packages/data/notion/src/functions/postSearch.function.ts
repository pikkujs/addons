// Search — Search endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { dataSourceObjectResponseSchema, pageObjectResponseSchema, partialDataSourceObjectResponseSchema, partialPageObjectResponseSchema } from '../notion.types.js'

export const PostSearchInput = z.object({
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  sort: z.union([z.object({
  timestamp: z.literal("last_edited_time"),
  direction: z.enum(["ascending", "descending"]),
}), z.object({
  property: z.literal("relevance"),
})]).optional(),
  query: z.string().optional(),
  start_cursor: z.string().uuid().optional(),
  page_size: z.number().optional(),
  filter: z.object({
  property: z.literal("object"),
  value: z.enum(["page", "data_source"]),
}).optional(),
})

export const PostSearchOutput = z.object({
  type: z.string(),
  page_or_data_source: z.object({}),
  object: z.string(),
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
  results: z.array(z.union([z.union([pageObjectResponseSchema, partialPageObjectResponseSchema]), z.union([partialDataSourceObjectResponseSchema, dataSourceObjectResponseSchema])])),
  request_status: z.object({
    type: z.enum(["complete", "incomplete"]),
    incomplete_reason: z.literal("query_result_limit_reached").optional(),
  }).optional(),
})

export const postSearch = pikkuSessionlessFunc({
  description: "Search by title",
  input: PostSearchInput,
  output: PostSearchOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/search", data) as any
  },
})
