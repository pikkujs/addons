// Pages — Page endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { pageObjectResponseSchema, partialPageObjectResponseSchema } from '../notion.types.js'

export const RetrieveAPageInput = z.object({
  page_id: z.string().describe("The ID of the page to retrieve."),
  filter_properties: z.array(z.string()).max(100).optional().describe("Supply a list of property IDs to filter properties in the response. Note that if a page doesn't have a property, it won't be included in the filtered response."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const RetrieveAPageOutput = z.union([partialPageObjectResponseSchema, pageObjectResponseSchema])

export const retrieveAPage = pikkuSessionlessFunc({
  description: "Retrieve a page",
  input: RetrieveAPageInput,
  output: RetrieveAPageOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("GET", "/v1/pages/{page_id}", data) as any
  },
})
