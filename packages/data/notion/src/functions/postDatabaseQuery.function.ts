// Data sources — Data source endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { dataSourceObjectResponseSchema, pageObjectResponseSchema, partialDataSourceObjectResponseSchema, partialPageObjectResponseSchema, viewFilterRequestSchema, viewSortRequestSchema } from '../notion.types.js'

const propertyOrTimestampFilterSchema = z.union([z.union([z.object({
  title: z.union([z.union([z.object({
    equals: z.string(),
  }), z.object({
    does_not_equal: z.string(),
  }), z.object({
    contains: z.string(),
  }), z.object({
    does_not_contain: z.string(),
  }), z.object({
    starts_with: z.string(),
  }), z.object({
    ends_with: z.string(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  rich_text: z.union([z.union([z.object({
    equals: z.string(),
  }), z.object({
    does_not_equal: z.string(),
  }), z.object({
    contains: z.string(),
  }), z.object({
    does_not_contain: z.string(),
  }), z.object({
    starts_with: z.string(),
  }), z.object({
    ends_with: z.string(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  number: z.union([z.union([z.object({
    equals: z.number(),
  }), z.object({
    does_not_equal: z.number(),
  }), z.object({
    greater_than: z.number(),
  }), z.object({
    less_than: z.number(),
  }), z.object({
    greater_than_or_equal_to: z.number(),
  }), z.object({
    less_than_or_equal_to: z.number(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  checkbox: z.union([z.object({
    equals: z.boolean(),
  }), z.object({
    does_not_equal: z.boolean(),
  })]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  select: z.union([z.union([z.object({
    equals: z.union([z.string(), z.array(z.string())]),
  }), z.object({
    does_not_equal: z.union([z.string(), z.array(z.string())]),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  multi_select: z.union([z.union([z.object({
    contains: z.union([z.string(), z.array(z.string())]),
  }), z.object({
    does_not_contain: z.union([z.string(), z.array(z.string())]),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  status: z.union([z.union([z.object({
    equals: z.union([z.string(), z.array(z.string())]),
  }), z.object({
    does_not_equal: z.union([z.string(), z.array(z.string())]),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  date: z.union([z.union([z.object({
    equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    this_week: z.object({}),
  }), z.object({
    past_week: z.object({}),
  }), z.object({
    past_month: z.object({}),
  }), z.object({
    past_year: z.object({}),
  }), z.object({
    next_week: z.object({}),
  }), z.object({
    next_month: z.object({}),
  }), z.object({
    next_year: z.object({}),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  people: z.union([z.union([z.object({
    contains: z.union([z.string(), z.string()]),
  }), z.object({
    does_not_contain: z.union([z.string(), z.string()]),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  files: z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  url: z.union([z.union([z.object({
    equals: z.string(),
  }), z.object({
    does_not_equal: z.string(),
  }), z.object({
    contains: z.string(),
  }), z.object({
    does_not_contain: z.string(),
  }), z.object({
    starts_with: z.string(),
  }), z.object({
    ends_with: z.string(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  email: z.union([z.union([z.object({
    equals: z.string(),
  }), z.object({
    does_not_equal: z.string(),
  }), z.object({
    contains: z.string(),
  }), z.object({
    does_not_contain: z.string(),
  }), z.object({
    starts_with: z.string(),
  }), z.object({
    ends_with: z.string(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  phone_number: z.union([z.union([z.object({
    equals: z.string(),
  }), z.object({
    does_not_equal: z.string(),
  }), z.object({
    contains: z.string(),
  }), z.object({
    does_not_contain: z.string(),
  }), z.object({
    starts_with: z.string(),
  }), z.object({
    ends_with: z.string(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  relation: z.union([z.union([z.object({
    contains: z.string(),
  }), z.object({
    does_not_contain: z.string(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  created_by: z.union([z.union([z.object({
    contains: z.union([z.string(), z.string()]),
  }), z.object({
    does_not_contain: z.union([z.string(), z.string()]),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  created_time: z.union([z.union([z.object({
    equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    this_week: z.object({}),
  }), z.object({
    past_week: z.object({}),
  }), z.object({
    past_month: z.object({}),
  }), z.object({
    past_year: z.object({}),
  }), z.object({
    next_week: z.object({}),
  }), z.object({
    next_month: z.object({}),
  }), z.object({
    next_year: z.object({}),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  last_edited_by: z.union([z.union([z.object({
    contains: z.union([z.string(), z.string()]),
  }), z.object({
    does_not_contain: z.union([z.string(), z.string()]),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  last_edited_time: z.union([z.union([z.object({
    equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    this_week: z.object({}),
  }), z.object({
    past_week: z.object({}),
  }), z.object({
    past_month: z.object({}),
  }), z.object({
    past_year: z.object({}),
  }), z.object({
    next_week: z.object({}),
  }), z.object({
    next_month: z.object({}),
  }), z.object({
    next_year: z.object({}),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  formula: z.union([z.object({
    string: z.union([z.union([z.object({
      equals: z.string(),
    }), z.object({
      does_not_equal: z.string(),
    }), z.object({
      contains: z.string(),
    }), z.object({
      does_not_contain: z.string(),
    }), z.object({
      starts_with: z.string(),
    }), z.object({
      ends_with: z.string(),
    })]), z.union([z.object({
      is_empty: z.boolean(),
    }), z.object({
      is_not_empty: z.boolean(),
    })])]),
  }), z.object({
    checkbox: z.union([z.object({
      equals: z.boolean(),
    }), z.object({
      does_not_equal: z.boolean(),
    })]),
  }), z.object({
    number: z.union([z.union([z.object({
      equals: z.number(),
    }), z.object({
      does_not_equal: z.number(),
    }), z.object({
      greater_than: z.number(),
    }), z.object({
      less_than: z.number(),
    }), z.object({
      greater_than_or_equal_to: z.number(),
    }), z.object({
      less_than_or_equal_to: z.number(),
    })]), z.union([z.object({
      is_empty: z.boolean(),
    }), z.object({
      is_not_empty: z.boolean(),
    })])]),
  }), z.object({
    date: z.union([z.union([z.object({
      equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      this_week: z.object({}),
    }), z.object({
      past_week: z.object({}),
    }), z.object({
      past_month: z.object({}),
    }), z.object({
      past_year: z.object({}),
    }), z.object({
      next_week: z.object({}),
    }), z.object({
      next_month: z.object({}),
    }), z.object({
      next_year: z.object({}),
    })]), z.union([z.object({
      is_empty: z.boolean(),
    }), z.object({
      is_not_empty: z.boolean(),
    })])]),
  })]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  unique_id: z.union([z.union([z.object({
    equals: z.number(),
  }), z.object({
    does_not_equal: z.number(),
  }), z.object({
    greater_than: z.number(),
  }), z.object({
    less_than: z.number(),
  }), z.object({
    greater_than_or_equal_to: z.number(),
  }), z.object({
    less_than_or_equal_to: z.number(),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  rollup: z.union([z.object({
    any: z.union([z.object({
      rich_text: z.union([z.union([z.object({
        equals: z.string(),
      }), z.object({
        does_not_equal: z.string(),
      }), z.object({
        contains: z.string(),
      }), z.object({
        does_not_contain: z.string(),
      }), z.object({
        starts_with: z.string(),
      }), z.object({
        ends_with: z.string(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      number: z.union([z.union([z.object({
        equals: z.number(),
      }), z.object({
        does_not_equal: z.number(),
      }), z.object({
        greater_than: z.number(),
      }), z.object({
        less_than: z.number(),
      }), z.object({
        greater_than_or_equal_to: z.number(),
      }), z.object({
        less_than_or_equal_to: z.number(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      checkbox: z.union([z.object({
        equals: z.boolean(),
      }), z.object({
        does_not_equal: z.boolean(),
      })]),
    }), z.object({
      select: z.union([z.union([z.object({
        equals: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_equal: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      multi_select: z.union([z.union([z.object({
        contains: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_contain: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      relation: z.union([z.union([z.object({
        contains: z.string(),
      }), z.object({
        does_not_contain: z.string(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      date: z.union([z.union([z.object({
        equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        this_week: z.object({}),
      }), z.object({
        past_week: z.object({}),
      }), z.object({
        past_month: z.object({}),
      }), z.object({
        past_year: z.object({}),
      }), z.object({
        next_week: z.object({}),
      }), z.object({
        next_month: z.object({}),
      }), z.object({
        next_year: z.object({}),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      people: z.union([z.union([z.object({
        contains: z.union([z.string(), z.string()]),
      }), z.object({
        does_not_contain: z.union([z.string(), z.string()]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      files: z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })]),
    }), z.object({
      status: z.union([z.union([z.object({
        equals: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_equal: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    })]),
  }), z.object({
    none: z.union([z.object({
      rich_text: z.union([z.union([z.object({
        equals: z.string(),
      }), z.object({
        does_not_equal: z.string(),
      }), z.object({
        contains: z.string(),
      }), z.object({
        does_not_contain: z.string(),
      }), z.object({
        starts_with: z.string(),
      }), z.object({
        ends_with: z.string(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      number: z.union([z.union([z.object({
        equals: z.number(),
      }), z.object({
        does_not_equal: z.number(),
      }), z.object({
        greater_than: z.number(),
      }), z.object({
        less_than: z.number(),
      }), z.object({
        greater_than_or_equal_to: z.number(),
      }), z.object({
        less_than_or_equal_to: z.number(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      checkbox: z.union([z.object({
        equals: z.boolean(),
      }), z.object({
        does_not_equal: z.boolean(),
      })]),
    }), z.object({
      select: z.union([z.union([z.object({
        equals: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_equal: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      multi_select: z.union([z.union([z.object({
        contains: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_contain: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      relation: z.union([z.union([z.object({
        contains: z.string(),
      }), z.object({
        does_not_contain: z.string(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      date: z.union([z.union([z.object({
        equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        this_week: z.object({}),
      }), z.object({
        past_week: z.object({}),
      }), z.object({
        past_month: z.object({}),
      }), z.object({
        past_year: z.object({}),
      }), z.object({
        next_week: z.object({}),
      }), z.object({
        next_month: z.object({}),
      }), z.object({
        next_year: z.object({}),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      people: z.union([z.union([z.object({
        contains: z.union([z.string(), z.string()]),
      }), z.object({
        does_not_contain: z.union([z.string(), z.string()]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      files: z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })]),
    }), z.object({
      status: z.union([z.union([z.object({
        equals: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_equal: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    })]),
  }), z.object({
    every: z.union([z.object({
      rich_text: z.union([z.union([z.object({
        equals: z.string(),
      }), z.object({
        does_not_equal: z.string(),
      }), z.object({
        contains: z.string(),
      }), z.object({
        does_not_contain: z.string(),
      }), z.object({
        starts_with: z.string(),
      }), z.object({
        ends_with: z.string(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      number: z.union([z.union([z.object({
        equals: z.number(),
      }), z.object({
        does_not_equal: z.number(),
      }), z.object({
        greater_than: z.number(),
      }), z.object({
        less_than: z.number(),
      }), z.object({
        greater_than_or_equal_to: z.number(),
      }), z.object({
        less_than_or_equal_to: z.number(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      checkbox: z.union([z.object({
        equals: z.boolean(),
      }), z.object({
        does_not_equal: z.boolean(),
      })]),
    }), z.object({
      select: z.union([z.union([z.object({
        equals: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_equal: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      multi_select: z.union([z.union([z.object({
        contains: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_contain: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      relation: z.union([z.union([z.object({
        contains: z.string(),
      }), z.object({
        does_not_contain: z.string(),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      date: z.union([z.union([z.object({
        equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
      }), z.object({
        this_week: z.object({}),
      }), z.object({
        past_week: z.object({}),
      }), z.object({
        past_month: z.object({}),
      }), z.object({
        past_year: z.object({}),
      }), z.object({
        next_week: z.object({}),
      }), z.object({
        next_month: z.object({}),
      }), z.object({
        next_year: z.object({}),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      people: z.union([z.union([z.object({
        contains: z.union([z.string(), z.string()]),
      }), z.object({
        does_not_contain: z.union([z.string(), z.string()]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    }), z.object({
      files: z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })]),
    }), z.object({
      status: z.union([z.union([z.object({
        equals: z.union([z.string(), z.array(z.string())]),
      }), z.object({
        does_not_equal: z.union([z.string(), z.array(z.string())]),
      })]), z.union([z.object({
        is_empty: z.boolean(),
      }), z.object({
        is_not_empty: z.boolean(),
      })])]),
    })]),
  }), z.object({
    date: z.union([z.union([z.object({
      equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
    }), z.object({
      this_week: z.object({}),
    }), z.object({
      past_week: z.object({}),
    }), z.object({
      past_month: z.object({}),
    }), z.object({
      past_year: z.object({}),
    }), z.object({
      next_week: z.object({}),
    }), z.object({
      next_month: z.object({}),
    }), z.object({
      next_year: z.object({}),
    })]), z.union([z.object({
      is_empty: z.boolean(),
    }), z.object({
      is_not_empty: z.boolean(),
    })])]),
  }), z.object({
    number: z.union([z.union([z.object({
      equals: z.number(),
    }), z.object({
      does_not_equal: z.number(),
    }), z.object({
      greater_than: z.number(),
    }), z.object({
      less_than: z.number(),
    }), z.object({
      greater_than_or_equal_to: z.number(),
    }), z.object({
      less_than_or_equal_to: z.number(),
    })]), z.union([z.object({
      is_empty: z.boolean(),
    }), z.object({
      is_not_empty: z.boolean(),
    })])]),
  })]),
  property: z.string(),
  type: z.string().optional(),
}), z.object({
  verification: z.object({
    status: z.enum(["verified", "expired", "none"]),
  }),
  property: z.string(),
  type: z.string().optional(),
})]), z.union([z.object({
  created_time: z.union([z.union([z.object({
    equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    this_week: z.object({}),
  }), z.object({
    past_week: z.object({}),
  }), z.object({
    past_month: z.object({}),
  }), z.object({
    past_year: z.object({}),
  }), z.object({
    next_week: z.object({}),
  }), z.object({
    next_month: z.object({}),
  }), z.object({
    next_year: z.object({}),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  timestamp: z.string(),
  type: z.string().optional(),
}), z.object({
  last_edited_time: z.union([z.union([z.object({
    equals: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_before: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    on_or_after: z.union([z.string().date(), z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])]),
  }), z.object({
    this_week: z.object({}),
  }), z.object({
    past_week: z.object({}),
  }), z.object({
    past_month: z.object({}),
  }), z.object({
    past_year: z.object({}),
  }), z.object({
    next_week: z.object({}),
  }), z.object({
    next_month: z.object({}),
  }), z.object({
    next_year: z.object({}),
  })]), z.union([z.object({
    is_empty: z.boolean(),
  }), z.object({
    is_not_empty: z.boolean(),
  })])]),
  timestamp: z.string(),
  type: z.string().optional(),
})])])

export const PostDatabaseQueryInput = z.object({
  data_source_id: z.string(),
  filter_properties: z.array(z.string()).optional().describe("Property names or IDs to include in each page's `properties` object. Other properties are left out. Repeat the parameter to pass more than one value, for example `filter_properties=title&filter_properties=Status`. Pages that aren't in a data source always return only `title`. From `2026-12-01`, a request without `filter_properties` returns only each page's title property."),
  "Notion-Version": z.enum(["2026-03-11", "2026-12-01"]).optional().describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-12-01`."),
  sorts: z.array(viewSortRequestSchema).optional(),
  filter: viewFilterRequestSchema.optional().describe("A property filter, timestamp filter, or compound and/or filter."),
  start_cursor: z.string().optional(),
  page_size: z.number().int().min(1).optional(),
  archive_status: z.enum(["active", "archived", "all"]).optional().describe("Select active pages, archived pages, or both. Defaults to active. Takes precedence over is_archived. Trashed pages remain excluded, and permissions still apply."),
  is_archived: z.boolean().optional().describe("Legacy archive selector. False selects active pages. True selects archived pages. Ignored when archive_status is provided."),
  result_type: z.enum(["page", "data_source"]).optional().describe("Optionally filter the results to only include pages or data sources. Regular, non-wiki databases only support page children. The default behavior is no result type filtering, in other words, returning both pages and data sources for wikis."),
})

export const PostDatabaseQueryOutput = z.object({
  type: z.string(),
  page_or_data_source: z.object({}),
  object: z.string(),
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
  results: z.array(z.union([z.union([pageObjectResponseSchema, partialPageObjectResponseSchema]), z.union([partialDataSourceObjectResponseSchema, dataSourceObjectResponseSchema])])),
  request_status: z.object({
    type: z.enum(["complete", "incomplete"]),
    incomplete_reason: z.literal("query_result_limit_reached").optional(),
  }).optional(),
})

export const postDatabaseQuery = pikkuSessionlessFunc({
  description: "Query a data source",
  input: PostDatabaseQueryInput,
  output: PostDatabaseQueryOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/data_sources/{data_source_id}/query", data) as any
  },
})
