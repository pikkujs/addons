import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const UsersIdentityInput = z.object({
  token: z.string().optional().describe("Authentication token. Requires scope: `identity.basic`"),
})

export const UsersIdentityOutput = z.union([z.object({
  ok: z.literal(true),
  team: z.object({
    id: z.string().regex(new RegExp("^[T][A-Z0-9]{2,}$")),
  }),
  user: z.object({
    id: z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$")),
    name: z.string(),
  }),
}), z.object({
  ok: z.literal(true),
  team: z.object({
    id: z.string().regex(new RegExp("^[T][A-Z0-9]{2,}$")),
  }),
  user: z.object({
    email: z.string().email(),
    id: z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$")),
    name: z.string(),
  }),
}), z.object({
  ok: z.literal(true),
  team: z.object({
    id: z.string().regex(new RegExp("^[T][A-Z0-9]{2,}$")),
  }),
  user: z.object({
    id: z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$")),
    image_192: z.string().url(),
    image_24: z.string().url(),
    image_32: z.string().url(),
    image_48: z.string().url(),
    image_512: z.string().url(),
    image_72: z.string().url(),
    name: z.string(),
  }),
}), z.object({
  ok: z.literal(true),
  team: z.object({
    domain: z.string(),
    id: z.string().regex(new RegExp("^[T][A-Z0-9]{2,}$")),
    image_102: z.string().url(),
    image_132: z.string().url(),
    image_230: z.string().url(),
    image_34: z.string().url(),
    image_44: z.string().url(),
    image_68: z.string().url(),
    image_88: z.string().url(),
    image_default: z.boolean(),
    name: z.string(),
  }),
  user: z.object({
    id: z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$")),
    name: z.string(),
  }),
})]).describe("Schema for successful response from users.identity method")

export const usersIdentity = pikkuSessionlessFunc({
  description: "Get a user's identity.",
  input: UsersIdentityInput,
  output: UsersIdentityOutput,
  func: async ({ slack }, data) => {
    return slack.call("GET", "/users.identity", data) as any
  },
})
