// Comments — Comment endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { commentObjectResponseSchema, partialCommentObjectResponseSchema } from '../notion.types.js'

export const DeleteACommentInput = z.object({
  comment_id: z.string().describe("The ID of the comment to delete."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const DeleteACommentOutput = z.union([partialCommentObjectResponseSchema, commentObjectResponseSchema])

export const deleteAComment = pikkuSessionlessFunc({
  description: "Delete a comment",
  input: DeleteACommentInput,
  output: DeleteACommentOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("DELETE", "/v1/comments/{comment_id}", data) as any
  },
})
