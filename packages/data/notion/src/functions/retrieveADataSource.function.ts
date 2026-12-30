// Data sources — Data source endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { dataSourceObjectResponseSchema, partialDataSourceObjectResponseSchema } from '../notion.types.js'

export const RetrieveADataSourceInput = z.object({
  data_source_id: z.string().describe("ID of a Notion data source."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const RetrieveADataSourceOutput = z.union([partialDataSourceObjectResponseSchema, dataSourceObjectResponseSchema])

export const retrieveADataSource = pikkuSessionlessFunc({
  description: "Retrieve a data source",
  input: RetrieveADataSourceInput,
  output: RetrieveADataSourceOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("GET", "/v1/data_sources/{data_source_id}", data) as any
  },
})
