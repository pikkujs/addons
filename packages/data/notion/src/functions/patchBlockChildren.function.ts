// Blocks — Block endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { blockObjectRequestSchema, blockObjectResponseSchema, partialBlockObjectResponseSchema } from '../notion.types.js'

export const PatchBlockChildrenInput = z.object({
  block_id: z.string(),
  "Notion-Version": z.enum(["2026-03-11", "2026-12-01"]).optional().describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-12-01`."),
  children: z.array(blockObjectRequestSchema).max(100),
  position: z.union([z.object({
    type: z.literal("after_block"),
    after_block: z.object({
      id: z.string(),
    }),
  }), z.object({
    type: z.literal("start"),
  }), z.object({
    type: z.literal("end"),
  })]).optional(),
  notifications: z.object({
    mode: z.enum(["default", "silent"]),
  }).describe("Controls the notifications Notion sends people about this change. Set mode to \"silent\" to skip page update notifications, @mention notifications, and notifications to people added to a Person property, or \"default\" to use the standard behavior. Database automations, reminders, and connection webhooks still work as usual. Page history, page activity, and workspace audit logs still record the change.").optional().describe("Controls the notifications Notion sends people about this change. Set mode to \"silent\" to skip page update notifications, @mention notifications, and notifications to people added to a Person property, or \"default\" to use the standard behavior. Database automations, reminders, and connection webhooks still work as usual. Page history, page activity, and workspace audit logs still record the change."),
})

export const PatchBlockChildrenOutput = z.object({
  type: z.literal("block"),
  block: z.object({}),
  object: z.literal("list"),
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
  results: z.array(z.union([partialBlockObjectResponseSchema, blockObjectResponseSchema])),
})

export const patchBlockChildren = pikkuSessionlessFunc({
  description: "Append block children",
  input: PatchBlockChildrenInput,
  output: PatchBlockChildrenOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("PATCH", "/v1/blocks/{block_id}/children", data) as any
  },
})
