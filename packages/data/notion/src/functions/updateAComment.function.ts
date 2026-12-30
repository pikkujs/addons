// Comments — Comment endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { commentObjectResponseSchema, partialCommentObjectResponseSchema } from '../notion.types.js'

export const UpdateACommentInput = z.object({
  comment_id: z.string().describe("The ID of the comment to update."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  body: z.union([z.object({
  rich_text: z.array(z.object({
    annotations: z.object({
      bold: z.boolean().optional().describe("Whether the text is formatted as bold."),
      italic: z.boolean().optional().describe("Whether the text is formatted as italic."),
      strikethrough: z.boolean().optional().describe("Whether the text is formatted with a strikethrough."),
      underline: z.boolean().optional().describe("Whether the text is formatted with an underline."),
      code: z.boolean().optional().describe("Whether the text is formatted as code."),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).optional().describe("The color of the text."),
    }).optional().describe("All rich text objects contain an annotations object that sets the styling for the rich text."),
  })).max(100).describe("An array of rich text objects that represent the updated content of the comment."),
}), z.object({
  markdown: z.string().describe("The updated content of the comment as a Markdown string. Comment Markdown supports inline formatting only (bold, italic, strikethrough, code, links), inline equations ($expression$), and mentions. Block-level Markdown such as fenced code blocks, headings, lists, tables, and blockquotes does not render as structured blocks in comments."),
})]),
})

export const UpdateACommentOutput = z.union([partialCommentObjectResponseSchema, commentObjectResponseSchema])

export const updateAComment = pikkuSessionlessFunc({
  description: "Update a comment",
  input: UpdateACommentInput,
  output: UpdateACommentOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("PATCH", "/v1/comments/{comment_id}", data) as any
  },
})
