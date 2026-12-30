// Databases — Database endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { databaseObjectResponseSchema, partialDatabaseObjectResponseSchema } from '../notion.types.js'

export const RetrieveDatabaseInput = z.object({
  database_id: z.string().describe("ID of a Notion database, a container for one or more data sources."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const RetrieveDatabaseOutput = z.union([partialDatabaseObjectResponseSchema, databaseObjectResponseSchema])

export const retrieveDatabase = pikkuSessionlessFunc({
  description: "Retrieve a database",
  input: RetrieveDatabaseInput,
  output: RetrieveDatabaseOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("GET", "/v1/databases/{database_id}", data) as any
  },
})
