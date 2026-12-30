// Pages — Page endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { botUserObjectResponseSchema, dateResponseSchema, equationRichTextItemResponseSchema, externalInternalOrExternalFileWithNameResponseSchema, fileInternalOrExternalFileWithNameResponseSchema, groupObjectResponseSchema, mentionRichTextItemResponseSchema, partialUserObjectResponseSchema, personUserObjectResponseSchema, richTextItemResponseCommonSchema, textRichTextItemResponseSchema, userObjectResponseCommonSchema, verificationPropertyResponseSchema, verificationPropertyUnverifiedResponseSchema } from '../notion.types.js'

export const RetrieveAPagePropertyInput = z.object({
  page_id: z.string(),
  property_id: z.string(),
  start_cursor: z.string().optional(),
  page_size: z.number().int().optional(),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const RetrieveAPagePropertyOutput = z.union([z.union([z.object({
  type: z.literal("number"),
  number: z.number().nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("url"),
  url: z.string().nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("select"),
  select: z.object({
    id: z.string(),
    name: z.string(),
    color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
  }).nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("multi_select"),
  multi_select: z.array(z.object({
    id: z.string(),
    name: z.string(),
    color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
  })).max(100),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("status"),
  status: z.object({
    id: z.string(),
    name: z.string(),
    color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
  }).nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("date"),
  date: dateResponseSchema.nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("email"),
  email: z.string().nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("phone_number"),
  phone_number: z.string().nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("checkbox"),
  checkbox: z.boolean(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("files"),
  files: z.array(z.union([z.object({
    name: z.string().describe("The name of the file."),
  }).merge(fileInternalOrExternalFileWithNameResponseSchema), z.object({
    name: z.string().describe("The name of the file."),
  }).merge(externalInternalOrExternalFileWithNameResponseSchema)])).max(100),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("created_by"),
  created_by: z.union([partialUserObjectResponseSchema, z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])]),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("created_time"),
  created_time: z.string().datetime(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("last_edited_by"),
  last_edited_by: z.union([partialUserObjectResponseSchema, z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])]),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("last_edited_time"),
  last_edited_time: z.string().datetime(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("formula"),
  formula: z.union([z.object({
    type: z.literal("string"),
    string: z.string().nullable(),
  }), z.object({
    type: z.literal("date"),
    date: dateResponseSchema.nullable(),
  }), z.object({
    type: z.literal("number"),
    number: z.number().nullable(),
  }), z.object({
    type: z.literal("boolean"),
    boolean: z.boolean().nullable(),
  }), z.object({
    type: z.literal("unsupported"),
    unsupported: z.object({}),
  })]),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("button"),
  button: z.object({}),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("unique_id"),
  unique_id: z.object({
    prefix: z.string().nullable(),
    number: z.number().nullable(),
  }),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("verification"),
  verification: z.union([verificationPropertyUnverifiedResponseSchema, verificationPropertyResponseSchema]).nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("place"),
  place: z.object({
    lat: z.number(),
    lon: z.number(),
    name: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    aws_place_id: z.string().nullable().optional(),
    google_place_id: z.string().nullable().optional(),
  }).nullable(),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("title"),
  title: z.union([richTextItemResponseCommonSchema.merge(textRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(mentionRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(equationRichTextItemResponseSchema)]),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("rich_text"),
  rich_text: z.union([richTextItemResponseCommonSchema.merge(textRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(mentionRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(equationRichTextItemResponseSchema)]),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("people"),
  people: z.union([z.union([partialUserObjectResponseSchema, z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])]), groupObjectResponseSchema]),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("relation"),
  relation: z.object({
    id: z.string().uuid(),
  }),
  object: z.literal("property_item"),
  id: z.string(),
}), z.object({
  type: z.literal("rollup"),
  rollup: z.union([z.object({
    type: z.literal("number"),
    number: z.number().nullable(),
    function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
  }), z.object({
    type: z.literal("date"),
    date: dateResponseSchema.nullable(),
    function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
  }), z.object({
    type: z.literal("array"),
    array: z.array(z.object({})).max(100),
    function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
  }), z.object({
    type: z.literal("unsupported"),
    unsupported: z.object({}),
    function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
  }), z.object({
    type: z.literal("incomplete"),
    incomplete: z.object({}),
    function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
  })]),
  object: z.literal("property_item"),
  id: z.string(),
})]), z.object({
  type: z.literal("property_item"),
  property_item: z.union([z.object({
    type: z.literal("title"),
    title: z.object({}),
    next_url: z.string().nullable(),
    id: z.string(),
  }), z.object({
    type: z.literal("rich_text"),
    rich_text: z.object({}),
    next_url: z.string().nullable(),
    id: z.string(),
  }), z.object({
    type: z.literal("people"),
    people: z.object({}),
    next_url: z.string().nullable(),
    id: z.string(),
  }), z.object({
    type: z.literal("relation"),
    relation: z.object({}),
    next_url: z.string().nullable(),
    id: z.string(),
  }), z.object({
    type: z.literal("rollup"),
    rollup: z.union([z.object({
      type: z.literal("number"),
      number: z.number().nullable(),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("date"),
      date: dateResponseSchema.nullable(),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("array"),
      array: z.array(z.object({})).max(100),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("unsupported"),
      unsupported: z.object({}),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("incomplete"),
      incomplete: z.object({}),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    })]),
    next_url: z.string().nullable(),
    id: z.string(),
  })]),
  object: z.literal("list"),
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
  results: z.array(z.union([z.object({
    type: z.literal("number"),
    number: z.number().nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("url"),
    url: z.string().nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("select"),
    select: z.object({
      id: z.string(),
      name: z.string(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    }).nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("multi_select"),
    multi_select: z.array(z.object({
      id: z.string(),
      name: z.string(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    })).max(100),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("status"),
    status: z.object({
      id: z.string(),
      name: z.string(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`").describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    }).nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("date"),
    date: dateResponseSchema.nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("email"),
    email: z.string().nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("phone_number"),
    phone_number: z.string().nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("checkbox"),
    checkbox: z.boolean(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("files"),
    files: z.array(z.union([z.object({
      name: z.string().describe("The name of the file."),
    }).merge(fileInternalOrExternalFileWithNameResponseSchema), z.object({
      name: z.string().describe("The name of the file."),
    }).merge(externalInternalOrExternalFileWithNameResponseSchema)])).max(100),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("created_by"),
    created_by: z.union([partialUserObjectResponseSchema, z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])]),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("created_time"),
    created_time: z.string().datetime(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("last_edited_by"),
    last_edited_by: z.union([partialUserObjectResponseSchema, z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])]),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("last_edited_time"),
    last_edited_time: z.string().datetime(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("formula"),
    formula: z.union([z.object({
      type: z.literal("string"),
      string: z.string().nullable(),
    }), z.object({
      type: z.literal("date"),
      date: dateResponseSchema.nullable(),
    }), z.object({
      type: z.literal("number"),
      number: z.number().nullable(),
    }), z.object({
      type: z.literal("boolean"),
      boolean: z.boolean().nullable(),
    }), z.object({
      type: z.literal("unsupported"),
      unsupported: z.object({}),
    })]),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("button"),
    button: z.object({}),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("unique_id"),
    unique_id: z.object({
      prefix: z.string().nullable(),
      number: z.number().nullable(),
    }),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("verification"),
    verification: z.union([verificationPropertyUnverifiedResponseSchema, verificationPropertyResponseSchema]).nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("place"),
    place: z.object({
      lat: z.number(),
      lon: z.number(),
      name: z.string().nullable().optional(),
      address: z.string().nullable().optional(),
      aws_place_id: z.string().nullable().optional(),
      google_place_id: z.string().nullable().optional(),
    }).nullable(),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("title"),
    title: z.union([richTextItemResponseCommonSchema.merge(textRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(mentionRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(equationRichTextItemResponseSchema)]),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("rich_text"),
    rich_text: z.union([richTextItemResponseCommonSchema.merge(textRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(mentionRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(equationRichTextItemResponseSchema)]),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("people"),
    people: z.union([z.union([partialUserObjectResponseSchema, z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])]), groupObjectResponseSchema]),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("relation"),
    relation: z.object({
      id: z.string().uuid(),
    }),
    object: z.literal("property_item"),
    id: z.string(),
  }), z.object({
    type: z.literal("rollup"),
    rollup: z.union([z.object({
      type: z.literal("number"),
      number: z.number().nullable(),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("date"),
      date: dateResponseSchema.nullable(),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("array"),
      array: z.array(z.object({})).max(100),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("unsupported"),
      unsupported: z.object({}),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    }), z.object({
      type: z.literal("incomplete"),
      incomplete: z.object({}),
      function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]),
    })]),
    object: z.literal("property_item"),
    id: z.string(),
  })])),
})])

export const retrieveAPageProperty = pikkuSessionlessFunc({
  description: "Retrieve a page property item",
  input: RetrieveAPagePropertyInput,
  output: RetrieveAPagePropertyOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("GET", "/v1/pages/{page_id}/properties/{property_id}", data) as any
  },
})
