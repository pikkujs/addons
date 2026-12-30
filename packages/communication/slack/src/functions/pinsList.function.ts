import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { objs_fileSchema, objs_messageSchema } from '../slack.types.js'

export const PinsListInput = z.object({
  token: z.string().describe("Authentication token. Requires scope: `pins:read`"),
  channel: z.string().describe("Channel to get pinned items for."),
})

export const PinsListOutput = z.union([z.object({
  items: z.array(z.union([z.object({
    created: z.number().int().optional(),
    created_by: z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$")).optional(),
    file: objs_fileSchema.optional(),
    type: z.literal("file").optional(),
  }), z.object({
    channel: z.string().regex(new RegExp("^[CGD][A-Z0-9]{8,}$")).optional(),
    created: z.number().int().optional(),
    created_by: z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$")).optional(),
    message: objs_messageSchema.optional(),
    type: z.literal("message").optional(),
  })])),
  ok: z.literal(true),
}), z.object({
  count: z.number().int(),
  ok: z.literal(true),
})]).describe("Schema for successful response from pins.list method")

export const pinsList = pikkuSessionlessFunc({
  description: "Lists items pinned to a channel.",
  input: PinsListInput,
  output: PinsListOutput,
  func: async ({ slack }, data) => {
    return slack.call("GET", "/pins.list", data) as any
  },
})
