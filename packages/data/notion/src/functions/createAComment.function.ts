// Comments — Comment endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { commentObjectResponseSchema, partialCommentObjectResponseSchema } from '../notion.types.js'

export const CreateACommentInput = z.object({
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  body: z.object({
  attachments: z.array(z.object({
    file_upload_id: z.string().describe("ID of a FileUpload object that has the status `uploaded`."),
    type: z.string().optional().describe("Always `file_upload`"),
  })).max(3).optional().describe("An array of files to attach to the comment. Maximum of 3 allowed."),
  display_name: z.union([z.object({
    type: z.string().describe("Always `integration`"),
  }), z.object({
    type: z.string().describe("Always `user`"),
  }), z.object({
    type: z.string().describe("Always `custom`"),
    custom: z.object({
      name: z.string().min(1).describe("The custom display name to use"),
    }),
  })]).optional().describe("Display name for the comment."),
}),
})

export const CreateACommentOutput = z.union([partialCommentObjectResponseSchema, commentObjectResponseSchema])

export const createAComment = pikkuSessionlessFunc({
  description: "Create a comment",
  input: CreateACommentInput,
  output: CreateACommentOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/comments", data) as any
  },
})
