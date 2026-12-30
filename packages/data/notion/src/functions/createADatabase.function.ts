// Data sources — Data source endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { dataSourceObjectResponseSchema, partialDataSourceObjectResponseSchema } from '../notion.types.js'

export const CreateADatabaseInput = z.object({
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  parent: z.object({
  type: z.string().optional().describe("Always `database_id`"),
  database_id: z.string().describe("The ID of the parent database (with or without dashes), for example, 195de9221179449fab8075a27c979105"),
}).describe("An object specifying the parent of the new data source to be created."),
  properties: z.record(z.string(), z.object({
  description: z.string().nullable().optional().describe("The description of the property."),
})).describe("Property schema of data source."),
  title: z.array(z.object({
  annotations: z.object({
    bold: z.boolean().optional().describe("Whether the text is formatted as bold."),
    italic: z.boolean().optional().describe("Whether the text is formatted as italic."),
    strikethrough: z.boolean().optional().describe("Whether the text is formatted with a strikethrough."),
    underline: z.boolean().optional().describe("Whether the text is formatted with an underline."),
    code: z.boolean().optional().describe("Whether the text is formatted as code."),
    color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).optional().describe("The color of the text."),
  }).optional().describe("All rich text objects contain an annotations object that sets the styling for the rich text."),
})).max(100).optional().describe("Title of data source as it appears in Notion."),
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
  })]).nullable().optional().describe("Page icon."),
})

export const CreateADatabaseOutput = z.union([partialDataSourceObjectResponseSchema, dataSourceObjectResponseSchema])

export const createADatabase = pikkuSessionlessFunc({
  description: "Create a data source",
  input: CreateADatabaseInput,
  output: CreateADatabaseOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/data_sources", data) as any
  },
})
