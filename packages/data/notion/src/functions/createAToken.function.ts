// OAuth — OAuth endpoints (basic authentication)

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, InternalServerError } from '@pikku/core/errors'

export const CreateATokenInput = z.object({
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  body: z.union([z.object({
  grant_type: z.string(),
  code: z.string(),
  redirect_uri: z.string().optional(),
  external_account: z.object({
    key: z.string(),
    name: z.string(),
  }).optional(),
}), z.object({
  grant_type: z.string(),
  refresh_token: z.string(),
})]),
})

export const CreateATokenOutput = z.object({
  access_token: z.string(),
  token_type: z.string(),
  refresh_token: z.string().nullable(),
  bot_id: z.string().uuid(),
  workspace_icon: z.string().nullable(),
  workspace_name: z.string().nullable(),
  workspace_id: z.string().uuid(),
  owner: z.union([z.object({
    type: z.literal("user"),
    user: z.union([z.object({
      type: z.literal("person"),
      person: z.object({
        email: z.string(),
        email_verified: z.boolean().optional(),
      }),
      name: z.string().nullable(),
      avatar_url: z.string().nullable(),
      id: z.string(),
      object: z.literal("user"),
    }), z.object({
      id: z.string().uuid(),
      object: z.literal("user").describe("Always `user`"),
    })]),
  }), z.object({
    type: z.literal("workspace"),
    workspace: z.literal(true),
  })]),
  duplicated_template_id: z.string().uuid().nullable(),
  request_id: z.string().uuid().optional(),
})

export const createAToken = pikkuSessionlessFunc({
  description: "Exchange an authorization code for an access and refresh token",
  input: CreateATokenInput,
  output: CreateATokenOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/oauth/token", data) as any
  },
})
