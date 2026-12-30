// Blocks — Block endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { blockObjectResponseSchema, contentWithRichTextAndColorRequestSchema, customBlockConfigurationRequestSchema, customEmojiPageIconRequestSchema, emojiPageIconRequestSchema, equationRichTextItemRequestSchema, externalPageIconRequestSchema, fileUploadPageIconRequestSchema, headerContentWithRichTextAndColorRequestSchema, iconPageIconRequestSchema, mentionRichTextItemRequestSchema, partialBlockObjectResponseSchema, richTextItemRequestCommonSchema, textRichTextItemRequestSchema } from '../notion.types.js'

export const UpdateABlockInput = z.object({
  block_id: z.string(),
  "Notion-Version": z.enum(["2026-03-11", "2026-12-01"]).optional().describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-12-01`."),
  data: z.union([z.union([z.object({
    embed: z.union([z.object({
      url: z.string().optional(),
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
    }), z.object({
      file_upload: z.object({
        id: z.string(),
      }),
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
    })]),
    type: z.literal("embed").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    bookmark: z.object({
      url: z.string().optional(),
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
    }),
    type: z.literal("bookmark").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    image: z.object({
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      external: z.object({
        url: z.string().min(1).max(2000),
      }).optional(),
      file_upload: z.object({
        id: z.string(),
      }).optional(),
    }),
    type: z.literal("image").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    video: z.object({
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      external: z.object({
        url: z.string().min(1).max(2000),
      }).optional(),
      file_upload: z.object({
        id: z.string(),
      }).optional(),
    }),
    type: z.literal("video").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    pdf: z.object({
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      external: z.object({
        url: z.string().min(1).max(2000),
      }).optional(),
      file_upload: z.object({
        id: z.string(),
      }).optional(),
    }),
    type: z.literal("pdf").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    file: z.object({
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      external: z.object({
        url: z.string().min(1).max(2000),
      }).optional(),
      file_upload: z.object({
        id: z.string(),
      }).optional(),
      name: z.string().min(1).max(100).optional(),
    }),
    type: z.literal("file").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    audio: z.object({
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      external: z.object({
        url: z.string().min(1).max(2000),
      }).optional(),
      file_upload: z.object({
        id: z.string(),
      }).optional(),
    }),
    type: z.literal("audio").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    code: z.object({
      rich_text: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      language: z.enum(["abap", "abc", "agda", "arduino", "ascii art", "assembly", "bash", "basic", "bnf", "c", "c#", "c++", "clojure", "coffeescript", "coq", "css", "dart", "dhall", "diff", "docker", "ebnf", "elixir", "elm", "erlang", "f#", "flow", "fortran", "gherkin", "glsl", "go", "graphql", "groovy", "haskell", "hcl", "html", "idris", "java", "javascript", "json", "julia", "kotlin", "latex", "less", "lisp", "livescript", "llvm ir", "lua", "makefile", "markdown", "markup", "matlab", "mathematica", "mermaid", "nix", "notion formula", "objective-c", "ocaml", "pascal", "perl", "php", "plain text", "powershell", "prolog", "protobuf", "purescript", "python", "r", "racket", "reason", "ruby", "rust", "sass", "scala", "scheme", "scss", "shell", "smalltalk", "solidity", "sql", "swift", "toml", "typescript", "vb.net", "verilog", "vhdl", "visual basic", "webassembly", "xml", "yaml", "java/c/c++/c#"]).optional(),
      caption: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
    }),
    type: z.literal("code").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    equation: z.object({
      expression: z.string(),
    }),
    type: z.literal("equation").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    divider: z.object({}),
    type: z.literal("divider").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    breadcrumb: z.object({}),
    type: z.literal("breadcrumb").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    tab: z.object({}),
    type: z.literal("tab").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    table_of_contents: z.object({
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    }),
    type: z.literal("table_of_contents").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    link_to_page: z.union([z.object({
      page_id: z.string(),
      type: z.literal("page_id").optional(),
    }), z.object({
      database_id: z.string(),
      type: z.literal("database_id").optional(),
    }), z.object({
      comment_id: z.string(),
      type: z.literal("comment_id").optional(),
    })]),
    type: z.literal("link_to_page").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    table_row: z.object({
      cells: z.array(z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)]))).max(100),
    }),
    type: z.literal("table_row").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    custom_block: customBlockConfigurationRequestSchema,
    type: z.literal("custom_block").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    heading_1: headerContentWithRichTextAndColorRequestSchema,
    type: z.literal("heading_1").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    heading_2: headerContentWithRichTextAndColorRequestSchema,
    type: z.literal("heading_2").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    heading_3: headerContentWithRichTextAndColorRequestSchema,
    type: z.literal("heading_3").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    heading_4: headerContentWithRichTextAndColorRequestSchema,
    type: z.literal("heading_4").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    paragraph: z.object({
      rich_text: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      icon: z.union([fileUploadPageIconRequestSchema, emojiPageIconRequestSchema, externalPageIconRequestSchema, customEmojiPageIconRequestSchema, iconPageIconRequestSchema]).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    }),
    type: z.literal("paragraph").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    bulleted_list_item: contentWithRichTextAndColorRequestSchema,
    type: z.literal("bulleted_list_item").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    numbered_list_item: contentWithRichTextAndColorRequestSchema,
    type: z.literal("numbered_list_item").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    quote: contentWithRichTextAndColorRequestSchema,
    type: z.literal("quote").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    to_do: z.object({
      rich_text: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      checked: z.boolean().optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    }),
    type: z.literal("to_do").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    toggle: contentWithRichTextAndColorRequestSchema,
    type: z.literal("toggle").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    template: z.object({
      rich_text: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100),
    }),
    type: z.literal("template").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    callout: z.object({
      rich_text: z.array(z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)])).max(100).optional(),
      icon: z.union([fileUploadPageIconRequestSchema, emojiPageIconRequestSchema, externalPageIconRequestSchema, customEmojiPageIconRequestSchema, iconPageIconRequestSchema]).optional(),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`").optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    }),
    type: z.literal("callout").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    synced_block: z.object({
      synced_from: z.object({
        block_id: z.string(),
        type: z.literal("block_id").optional(),
      }).nullable(),
    }),
    type: z.literal("synced_block").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    table: z.object({
      has_column_header: z.boolean().optional(),
      has_row_header: z.boolean().optional(),
    }),
    type: z.literal("table").optional(),
    in_trash: z.boolean().optional(),
  }), z.object({
    column: z.object({
      width_ratio: z.number().gt(0).lt(1).optional().describe("Ratio between 0 and 1 of the width of this column relative to all columns in the list. If not provided, uses an equal width."),
    }),
    type: z.literal("column").optional(),
    in_trash: z.boolean().optional(),
  })]), z.object({
    in_trash: z.boolean().optional(),
  })]),
})

export const UpdateABlockOutput = z.union([partialBlockObjectResponseSchema, blockObjectResponseSchema])

export const updateABlock = pikkuSessionlessFunc({
  description: "Update a block",
  input: UpdateABlockInput,
  output: UpdateABlockOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("PATCH", "/v1/blocks/{block_id}", data) as any
  },
})
