// Blocks — Block endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { blockObjectResponseSchema, partialBlockObjectResponseSchema } from '../notion.types.js'

export const GetBlockChildrenInput = z.object({
  block_id: z.string(),
  start_cursor: z.string().uuid().optional(),
  page_size: z.number().optional(),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const GetBlockChildrenOutput = z.object({
  type: z.literal("block"),
  block: z.object({}),
  object: z.literal("list"),
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
  results: z.array(z.union([partialBlockObjectResponseSchema, blockObjectResponseSchema])),
})

export const getBlockChildren = pikkuSessionlessFunc({
  description: "Retrieve block children",
  input: GetBlockChildrenInput,
  output: GetBlockChildrenOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("GET", "/v1/blocks/{block_id}/children", data) as any
  },
})
