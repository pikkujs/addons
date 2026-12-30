// Pages — Page endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { pageObjectResponseSchema, partialPageObjectResponseSchema } from '../notion.types.js'

export const MovePageInput = z.object({
  page_id: z.string().describe("The ID of the page to move."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  parent: z.union([z.object({
  page_id: z.string().describe("The ID of the parent page (with or without dashes), for example, 195de9221179449fab8075a27c979105"),
  type: z.string().optional().describe("Always `page_id`"),
}), z.object({
  data_source_id: z.string().describe("The ID of the parent data source (collection), with or without dashes. For example, f336d0bc-b841-465b-8045-024475c079dd"),
  type: z.string().optional().describe("Always `data_source_id`"),
})]).describe("The new parent of the page."),
})

export const MovePageOutput = z.union([partialPageObjectResponseSchema, pageObjectResponseSchema])

export const movePage = pikkuSessionlessFunc({
  description: "Move a page",
  input: MovePageInput,
  output: MovePageOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/pages/{page_id}/move", data) as any
  },
})
