// Pages — Page endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { dateRequestSchema, equationRichTextItemRequestSchema, fileUploadWithOptionalNameRequestSchema, groupObjectRequestSchema, internalOrExternalFileWithNameRequestSchema, mentionRichTextItemRequestSchema, pageObjectResponseSchema, partialPageObjectResponseSchema, partialUserObjectRequestSchema, richTextItemRequestCommonSchema, textRichTextItemRequestSchema } from '../notion.types.js'

export const PatchPageInput = z.object({
  page_id: z.string(),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  properties: z.record(z.string(), z.union([z.object({
    title: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100),
    type: z.literal("title").optional(),
  }), z.object({
    rich_text: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100),
    type: z.literal("rich_text").optional(),
  }), z.object({
    number: z.number().nullable(),
    type: z.literal("number").optional(),
  }), z.object({
    url: z.string().min(1).max(2000).nullable(),
    type: z.literal("url").optional(),
  }), z.object({
    select: z.union([z.object({
      id: z.string().min(1).max(100),
      name: z.string().min(1).max(2000).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
      description: z.string().min(1).max(2000).nullable().optional(),
    }), z.object({
      name: z.string().min(1).max(2000),
      id: z.string().min(1).max(100).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
      description: z.string().min(1).max(2000).nullable().optional(),
    })]).nullable(),
    type: z.literal("select").optional(),
  }), z.object({
    multi_select: z.array(z.union([z.object({
      id: z.string().min(1).max(100),
      name: z.string().min(1).max(2000).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
      description: z.string().min(1).max(2000).nullable().optional(),
    }), z.object({
      name: z.string().min(1).max(2000),
      id: z.string().min(1).max(100).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
      description: z.string().min(1).max(2000).nullable().optional(),
    })])).max(100),
    type: z.literal("multi_select").optional(),
  }), z.object({
    people: z.array(z.union([partialUserObjectRequestSchema, groupObjectRequestSchema])).max(1000),
    type: z.literal("people").optional(),
  }), z.object({
    email: z.string().min(1).max(100).nullable(),
    type: z.literal("email").optional(),
  }), z.object({
    phone_number: z.string().min(1).max(100).nullable(),
    type: z.literal("phone_number").optional(),
  }), z.object({
    date: dateRequestSchema.nullable(),
    type: z.literal("date").optional(),
  }), z.object({
    checkbox: z.boolean(),
    type: z.literal("checkbox").optional(),
  }), z.object({
    relation: z.array(z.object({
      id: z.string(),
    })).max(100),
    type: z.literal("relation").optional(),
  }), z.object({
    files: z.array(z.union([internalOrExternalFileWithNameRequestSchema, fileUploadWithOptionalNameRequestSchema])).max(100),
    type: z.literal("files").optional(),
  }), z.object({
    status: z.union([z.object({
      id: z.string().min(1).max(100),
      name: z.string().min(1).max(2000).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
      description: z.string().min(1).max(2000).nullable().optional(),
    }), z.object({
      name: z.string().min(1).max(2000),
      id: z.string().min(1).max(100).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
      description: z.string().min(1).max(2000).nullable().optional(),
    })]).nullable(),
    type: z.literal("status").optional(),
  }), z.object({
    place: z.object({
      lat: z.number(),
      lon: z.number(),
      name: z.string().nullable().optional(),
      address: z.string().nullable().optional(),
      aws_place_id: z.string().nullable().optional(),
      google_place_id: z.string().nullable().optional(),
    }).nullable(),
    type: z.literal("place").optional(),
  }), z.object({
    verification: z.union([z.object({
      state: z.literal("verified"),
      date: dateRequestSchema.optional(),
    }), z.object({
      state: z.literal("unverified"),
    })]),
    type: z.literal("verification").optional(),
  })])).optional(),
  icon: z.union([z.object({
    type: z.literal("file_upload").optional().describe("Always `file_upload`"),
    file_upload: z.object({
      id: z.string().describe("ID of a FileUpload object that has the status `uploaded`."),
    }),
  }), z.object({
    type: z.literal("emoji").optional().describe("Always `emoji`"),
    emoji: z.string().describe("An emoji character."),
  }), z.object({
    type: z.literal("external").optional().describe("Always `external`"),
    external: z.object({
      url: z.string().describe("The URL of the external file."),
    }),
  }), z.object({
    type: z.literal("custom_emoji").optional().describe("Always `custom_emoji`"),
    custom_emoji: z.object({
      id: z.string().describe("The ID of the custom emoji."),
      name: z.string().optional().describe("The name of the custom emoji."),
      url: z.string().optional().describe("The URL of the custom emoji."),
    }),
  }), z.object({
    type: z.literal("icon").optional().describe("Always `icon`"),
    icon: z.object({
      name: z.string().describe("The name of the Notion icon (e.g. pizza, meeting, home). See the Notion icon picker for valid names."),
      color: z.enum(["gray", "lightgray", "brown", "yellow", "orange", "green", "blue", "purple", "pink", "red"]).optional().describe("The color variant of the icon. Defaults to gray if not specified. Valid values: gray, lightgray, brown, yellow, orange, green, blue, purple, pink, red."),
    }).describe("A Notion native icon, specified by name and optional color."),
  })]).nullable().optional(),
  cover: z.union([z.object({
    type: z.literal("file_upload").optional().describe("Always `file_upload`"),
    file_upload: z.object({
      id: z.string().describe("ID of a FileUpload object that has the status `uploaded`."),
    }).describe("The file upload for the cover."),
  }), z.object({
    type: z.literal("external").optional().describe("Always `external`"),
    external: z.object({
      url: z.string().describe("The URL of the external file."),
    }).describe("External URL for the cover."),
  })]).nullable().optional(),
  is_locked: z.boolean().optional().describe("Whether the page should be locked from editing in the Notion app UI. If not provided, the locked state will not be updated."),
  template: z.union([z.object({
  type: z.string(),
  timezone: z.string().optional().describe("IANA timezone to use when resolving template variables like @now and @today (e.g. 'America/New_York'). Defaults to the authorizing user's timezone for public integrations, or UTC for internal integrations."),
}), z.object({
  type: z.string(),
  template_id: z.string(),
  timezone: z.string().optional().describe("IANA timezone to use when resolving template variables like @now and @today (e.g. 'America/New_York'). Defaults to the authorizing user's timezone for public integrations, or UTC for internal integrations."),
})]).optional(),
  erase_content: z.boolean().optional().describe("Whether to erase all existing content from the page. When used with a template, the template content replaces the existing content. When used without a template, simply clears the page content."),
  in_trash: z.boolean().optional(),
  is_archived: z.boolean().optional(),
})

export const PatchPageOutput = z.union([pageObjectResponseSchema, partialPageObjectResponseSchema])

export const patchPage = pikkuSessionlessFunc({
  description: "Update page",
  input: PatchPageInput,
  output: PatchPageOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("PATCH", "/v1/pages/{page_id}", data) as any
  },
})
