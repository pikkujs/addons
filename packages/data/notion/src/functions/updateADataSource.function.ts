// Data sources — Data source endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { dataSourceObjectResponseSchema, partialDataSourceObjectResponseSchema } from '../notion.types.js'

export const UpdateADataSourceInput = z.object({
  data_source_id: z.string().describe("ID of a Notion data source."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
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
  properties: z.record(z.string(), z.union([z.union([z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("number").optional().describe("Always `number`"),
    number: z.object({
      format: z.string().optional(),
    }),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("formula").optional().describe("Always `formula`"),
    formula: z.object({
      expression: z.string().optional(),
    }),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("select").optional().describe("Always `select`"),
    select: z.object({
      options: z.array(z.union([z.object({
        color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
        description: z.string().nullable().optional(),
        name: z.string(),
        id: z.string().optional(),
      }), z.object({
        color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
        description: z.string().nullable().optional(),
        id: z.string(),
        name: z.string().optional(),
      })])).max(1000).optional(),
    }),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("multi_select").optional().describe("Always `multi_select`"),
    multi_select: z.object({
      options: z.array(z.union([z.object({
        color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
        description: z.string().nullable().optional(),
        name: z.string(),
        id: z.string().optional(),
      }), z.object({
        color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
        description: z.string().nullable().optional(),
        id: z.string(),
        name: z.string().optional(),
      })])).max(1000).optional(),
    }),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("status").optional().describe("Always `status`"),
    status: z.object({
      options: z.array(z.union([z.object({
        color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
        description: z.string().nullable().optional(),
        group: z.enum(["To-do", "In progress", "Complete"]).describe("One of: `To-do`, `In progress`, `Complete`").optional().describe("One of: `To-do`, `In progress`, `Complete`"),
        name: z.string(),
        id: z.string().optional(),
      }), z.object({
        color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
        description: z.string().nullable().optional(),
        group: z.enum(["To-do", "In progress", "Complete"]).describe("One of: `To-do`, `In progress`, `Complete`").optional().describe("One of: `To-do`, `In progress`, `Complete`"),
        id: z.string(),
        name: z.string().optional(),
      })])).max(1000).optional().describe("Status options to add or update. Use group to assign an option to To-do, In progress, or Complete. Existing options keep their current group when group is omitted; new options use To-do when present, or the first existing group otherwise."),
    }),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("relation").optional().describe("Always `relation`"),
    relation: z.union([z.object({
      data_source_id: z.string(),
      type: z.literal("single_property").optional().describe("Always `single_property`"),
      single_property: z.object({}),
    }), z.object({
      data_source_id: z.string(),
      type: z.literal("dual_property").optional().describe("Always `dual_property`"),
      dual_property: z.object({
        synced_property_id: z.string().optional(),
        synced_property_name: z.string().optional(),
      }),
    })]),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("rollup").optional().describe("Always `rollup`"),
    rollup: z.union([z.object({
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]).describe("The function to use for the rollup, e.g. count, count_values, percent_not_empty, max."),
      relation_property_name: z.string(),
      rollup_property_name: z.string(),
    }), z.object({
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]).describe("The function to use for the rollup, e.g. count, count_values, percent_not_empty, max."),
      relation_property_id: z.string(),
      rollup_property_name: z.string(),
    }), z.object({
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]).describe("The function to use for the rollup, e.g. count, count_values, percent_not_empty, max."),
      relation_property_name: z.string(),
      rollup_property_id: z.string(),
    }), z.object({
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]).describe("The function to use for the rollup, e.g. count, count_values, percent_not_empty, max."),
      relation_property_id: z.string(),
      rollup_property_id: z.string(),
    })]),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("unique_id").optional().describe("Always `unique_id`"),
    unique_id: z.object({
      prefix: z.string().nullable().optional(),
    }),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("title").optional().describe("Always `title`"),
    title: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("rich_text").optional().describe("Always `rich_text`"),
    rich_text: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("url").optional().describe("Always `url`"),
    url: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("people").optional().describe("Always `people`"),
    people: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("files").optional().describe("Always `files`"),
    files: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("email").optional().describe("Always `email`"),
    email: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("phone_number").optional().describe("Always `phone_number`"),
    phone_number: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("date").optional().describe("Always `date`"),
    date: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("checkbox").optional().describe("Always `checkbox`"),
    checkbox: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("created_by").optional().describe("Always `created_by`"),
    created_by: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("created_time").optional().describe("Always `created_time`"),
    created_time: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("last_edited_by").optional().describe("Always `last_edited_by`"),
    last_edited_by: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("last_edited_time").optional().describe("Always `last_edited_time`"),
    last_edited_time: z.object({}),
  }), z.object({
    name: z.string().optional().describe("The name of the property."),
    description: z.string().min(1).max(280).nullable().optional().describe("The description of the property."),
    type: z.literal("place").optional().describe("Always `place`"),
    place: z.object({}),
  })]), z.object({
    name: z.string().describe("The new name of the property."),
  })]).nullable()).optional().describe("The property schema of the data source. The keys are property names or IDs, and the values are property configuration objects. Properties set to null will be removed."),
  in_trash: z.boolean().optional().describe("Whether the database should be moved to or from the trash. If not provided, the trash status will not be updated."),
  parent: z.object({
  type: z.string().optional().describe("Always `database_id`"),
  database_id: z.string().describe("The ID of the parent database (with or without dashes), for example, 195de9221179449fab8075a27c979105"),
}).optional().describe("The parent of the data source, when moving it to a different database. If not provided, the parent will not be updated."),
})

export const UpdateADataSourceOutput = z.union([partialDataSourceObjectResponseSchema, dataSourceObjectResponseSchema])

export const updateADataSource = pikkuSessionlessFunc({
  description: "Update a data source",
  input: UpdateADataSourceInput,
  output: UpdateADataSourceOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("PATCH", "/v1/data_sources/{data_source_id}", data) as any
  },
})
