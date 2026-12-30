// Pages — Page endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { blockObjectRequestSchema, customBlockConfigurationRequestSchema, customEmojiPageIconRequestSchema, emojiPageIconRequestSchema, externalPageCoverRequestSchema, externalPageIconRequestSchema, fileUploadPageCoverRequestSchema, fileUploadPageIconRequestSchema, iconPageIconRequestSchema, pageObjectResponseSchema, pagePropertiesRequestSchema, partialPageObjectResponseSchema } from '../notion.types.js'

export const PostPageInput = z.object({
  filter_properties: z.array(z.string()).optional().describe("Property names or IDs to include in each page's `properties` object. Other properties are left out. Repeat the parameter to pass more than one value, for example `filter_properties=title&filter_properties=Status`. Pages that aren't in a data source always return only `title`."),
  "Notion-Version": z.enum(["2026-03-11", "2026-12-01"]).optional().describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-12-01`."),
  parent: z.union([z.object({
    page_id: z.string(),
    type: z.literal("page_id").optional(),
  }), z.object({
    database_id: z.string(),
    type: z.literal("database_id").optional(),
  }), z.object({
    data_source_id: z.string(),
    type: z.literal("data_source_id").optional(),
  }), z.object({
    workspace: z.literal(true),
    type: z.literal("workspace").optional(),
  })]).optional(),
  custom_page: customBlockConfigurationRequestSchema.optional(),
  properties: pagePropertiesRequestSchema.optional(),
  icon: z.union([fileUploadPageIconRequestSchema, emojiPageIconRequestSchema, externalPageIconRequestSchema, customEmojiPageIconRequestSchema, iconPageIconRequestSchema]).nullable().optional(),
  cover: z.union([fileUploadPageCoverRequestSchema, externalPageCoverRequestSchema]).nullable().optional(),
  content: z.array(blockObjectRequestSchema).max(100).optional(),
  children: z.array(blockObjectRequestSchema).max(100).optional(),
  markdown: z.string().optional().describe("Page content as Markdown, in the syntax set by `markdown_version`: Notion-flavored Markdown (`v2`, recommended) or enhanced markdown (`v1`, deprecated, the default on `2026-03-11` and older). Mutually exclusive with content/children."),
  allow_async: z.boolean().optional().describe("Set to true to receive an async_task response for markdown page creation. Only supported when markdown is provided."),
  markdown_version: z.enum(["v1", "v2"]).optional().describe("The Markdown syntax to use. `v2` is [Notion-flavored Markdown](/guides/data-apis/notion-flavored-markdown) and is recommended. `v1` is enhanced markdown. It's deprecated. It's the default on `2026-03-11` and older. On `2026-12-01`, `v2` is the default and `v1` returns a `400` `validation_error`."),
  template: z.union([z.object({
    type: z.literal("none"),
  }), z.object({
    type: z.literal("default"),
    timezone: z.string().describe("IANA timezone to use when resolving template variables like @now and @today (e.g. 'America/New_York'). Defaults to the authorizing user's timezone for public integrations, or UTC for internal integrations.").optional().describe("IANA timezone to use when resolving template variables like @now and @today (e.g. 'America/New_York'). Defaults to the authorizing user's timezone for public integrations, or UTC for internal integrations."),
  }), z.object({
    type: z.literal("template_id"),
    template_id: z.string(),
    timezone: z.string().describe("IANA timezone to use when resolving template variables like @now and @today (e.g. 'America/New_York'). Defaults to the authorizing user's timezone for public integrations, or UTC for internal integrations.").optional().describe("IANA timezone to use when resolving template variables like @now and @today (e.g. 'America/New_York'). Defaults to the authorizing user's timezone for public integrations, or UTC for internal integrations."),
  })]).optional(),
  position: z.union([z.object({
    type: z.literal("after_block"),
    after_block: z.object({
      id: z.string(),
    }),
  }), z.object({
    type: z.literal("page_start"),
  }), z.object({
    type: z.literal("page_end"),
  })]).optional(),
  notifications: z.object({
    mode: z.enum(["default", "silent"]),
  }).describe("Controls the notifications Notion sends people about this change. Set mode to \"silent\" to skip page update notifications, @mention notifications, and notifications to people added to a Person property, or \"default\" to use the standard behavior. Database automations, reminders, and connection webhooks still work as usual. Page history, page activity, and workspace audit logs still record the change.").optional().describe("Controls the notifications Notion sends people about this change. Set mode to \"silent\" to skip page update notifications, @mention notifications, and notifications to people added to a Person property, or \"default\" to use the standard behavior. Database automations, reminders, and connection webhooks still work as usual. Page history, page activity, and workspace audit logs still record the change."),
})

export const PostPageOutput = z.union([pageObjectResponseSchema, partialPageObjectResponseSchema])

export const postPage = pikkuSessionlessFunc({
  description: "Create a page",
  input: PostPageInput,
  output: PostPageOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/pages", data) as any
  },
})
