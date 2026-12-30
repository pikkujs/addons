import { z } from 'zod'

export const workspaceParentForBlockBasedObjectResponseSchema = z.object({
  type: z.literal("workspace").describe("The parent type."),
  workspace: z.literal(true).describe("Always true for workspace parent."),
})
export type workspaceParentForBlockBasedObjectResponse = z.infer<typeof workspaceParentForBlockBasedObjectResponseSchema>

export const viewTimestampFilterResponseSchema = z.object({
  timestamp: z.enum(["created_time", "last_edited_time"]).describe("The timestamp to filter on."),
}).describe("A filter condition on a timestamp (created_time or last_edited_time). The timestamp field specifies which timestamp, and a matching field contains the date filter condition.")
export type viewTimestampFilterResponse = z.infer<typeof viewTimestampFilterResponseSchema>

export const propertySortResponseSchema = z.object({
  property: z.string().describe("The name or ID of the property to sort by."),
  direction: z.enum(["ascending", "descending"]).describe("Sort direction."),
})
export type propertySortResponse = z.infer<typeof propertySortResponseSchema>

export const timestampSortResponseSchema = z.object({
  timestamp: z.enum(["created_time", "last_edited_time"]).describe("The timestamp to sort by."),
  direction: z.enum(["ascending", "descending"]).describe("Sort direction."),
})
export type timestampSortResponse = z.infer<typeof timestampSortResponseSchema>

export const viewSortResponseSchema = z.union([propertySortResponseSchema, timestampSortResponseSchema]).describe("Sort for the view. Can sort by property or timestamp.")
export type viewSortResponse = z.infer<typeof viewSortResponseSchema>

export const viewSortRequestSchema = z.union([z.object({
  property: z.string(),
  direction: z.enum(["ascending", "descending"]),
}), z.object({
  timestamp: z.enum(["created_time", "last_edited_time"]),
  direction: z.enum(["ascending", "descending"]),
})]).describe("Sort by property name or ID, or by timestamp.")
export type viewSortRequest = z.infer<typeof viewSortRequestSchema>

export const viewPropertyFilterResponseSchema = z.object({
  property: z.string().describe("The name or ID of the property to filter on."),
}).describe("A filter condition on a specific property. The property field specifies which property to filter, and an additional field specifies the filter type and condition (e.g., title, rich_text, number, checkbox, select, multi_select, date, people, files, relation, formula, rollup, etc.).")
export type viewPropertyFilterResponse = z.infer<typeof viewPropertyFilterResponseSchema>

export const viewPropertyConfigResponseSchema = z.object({
  property_id: z.string().describe("Property ID (stable identifier)."),
  property_name: z.string().optional().describe("Property name (convenience field, not stable across renames)."),
  visible: z.boolean().optional().describe("Whether this property is visible in the view."),
  width: z.number().int().min(0).optional().describe("Width of the property column in pixels (table view only)."),
  wrap: z.boolean().optional().describe("Whether to wrap content in this property cell/card."),
  status_show_as: z.enum(["select", "checkbox"]).optional().describe("How to display status properties (as select dropdown or checkbox)."),
  card_property_width_mode: z.enum(["full_line", "inline"]).optional().describe("Property width mode in compact card layouts (board/gallery)."),
  date_format: z.enum(["full", "short", "month_day_year", "day_month_year", "year_month_day", "relative"]).optional().describe("Date display format (date properties only). \"full\" = localized full date, \"short\" = month and day, \"month_day_year\" = MM/DD/YYYY, \"day_month_year\" = DD/MM/YYYY, \"year_month_day\" = YYYY/MM/DD, \"relative\" = relative dates."),
  time_format: z.enum(["12_hour", "24_hour", "hidden"]).optional().describe("Time display format (date properties only). \"12_hour\" = 12-hour clock with AM/PM, \"24_hour\" = 24-hour clock, \"hidden\" = hide time."),
})
export type viewPropertyConfigResponse = z.infer<typeof viewPropertyConfigResponseSchema>

export const viewPropertyConfigRequestSchema = z.object({
  property_id: z.string().describe("Property ID (stable identifier)."),
  visible: z.boolean().optional().describe("Whether this property is visible in the view."),
  width: z.number().int().min(1).optional().describe("Width of the property column in pixels (table view only)."),
  wrap: z.boolean().optional().describe("Whether to wrap content in this property cell/card."),
  status_show_as: z.enum(["select", "checkbox"]).optional().describe("How to display status properties (select dropdown or checkbox)."),
  card_property_width_mode: z.enum(["full_line", "inline"]).optional().describe("Property width mode in compact card layouts (board/gallery)."),
  date_format: z.enum(["full", "short", "month_day_year", "day_month_year", "year_month_day", "relative"]).optional().describe("Date display format (date properties only)."),
  time_format: z.enum(["12_hour", "24_hour", "hidden"]).optional().describe("Time display format (date properties only)."),
})
export type viewPropertyConfigRequest = z.infer<typeof viewPropertyConfigRequestSchema>

export const viewNestedFilterResponseSchema = z.union([viewPropertyFilterResponseSchema, viewTimestampFilterResponseSchema, z.object({
  or: z.array(z.union([viewPropertyFilterResponseSchema, viewTimestampFilterResponseSchema])).optional().describe("Filters combined with OR logic."),
  and: z.array(z.union([viewPropertyFilterResponseSchema, viewTimestampFilterResponseSchema])).optional().describe("Filters combined with AND logic."),
})]).describe("A filter that can be a property filter, timestamp filter, or nested compound filter.")
export type viewNestedFilterResponse = z.infer<typeof viewNestedFilterResponseSchema>

export const viewFilterResponseSchema = z.union([viewPropertyFilterResponseSchema, viewTimestampFilterResponseSchema, z.object({
  or: z.array(viewNestedFilterResponseSchema).optional().describe("Filters combined with OR logic."),
  and: z.array(viewNestedFilterResponseSchema).optional().describe("Filters combined with AND logic."),
})]).describe("Filter for the view. Can be a property filter (filter by property value), timestamp filter (filter by created_time or last_edited_time), or compound filter (combine filters with and/or logic). Compound filters support up to 2 levels of nesting.")
export type viewFilterResponse = z.infer<typeof viewFilterResponseSchema>

export const existencePropertyFilterSchema = z.union([z.object({
  is_empty: z.literal(true),
}), z.object({
  is_not_empty: z.literal(true),
})])
export type existencePropertyFilter = z.infer<typeof existencePropertyFilterSchema>

export const textPropertyFilterSchema = z.union([z.union([z.object({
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
})]), existencePropertyFilterSchema])
export type textPropertyFilter = z.infer<typeof textPropertyFilterSchema>

export const numberPropertyFilterSchema = z.union([z.union([z.object({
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
})]), existencePropertyFilterSchema])
export type numberPropertyFilter = z.infer<typeof numberPropertyFilterSchema>

export const checkboxPropertyFilterSchema = z.union([z.object({
  equals: z.boolean(),
}), z.object({
  does_not_equal: z.boolean(),
})])
export type checkboxPropertyFilter = z.infer<typeof checkboxPropertyFilterSchema>

export const stringOrStringArraySchema = z.union([z.string(), z.array(z.string())])
export type stringOrStringArray = z.infer<typeof stringOrStringArraySchema>

export const selectPropertyFilterSchema = z.union([z.union([z.object({
  equals: stringOrStringArraySchema,
}), z.object({
  does_not_equal: stringOrStringArraySchema,
})]), existencePropertyFilterSchema])
export type selectPropertyFilter = z.infer<typeof selectPropertyFilterSchema>

export const multiSelectPropertyFilterSchema = z.union([z.union([z.object({
  contains: stringOrStringArraySchema,
}), z.object({
  does_not_contain: stringOrStringArraySchema,
})]), existencePropertyFilterSchema])
export type multiSelectPropertyFilter = z.infer<typeof multiSelectPropertyFilterSchema>

export const stringRequestSchema = z.string().min(1).max(100)
export type stringRequest = z.infer<typeof stringRequestSchema>

export const statusGroupNamesSchema = z.union([stringRequestSchema, z.array(stringRequestSchema)])
export type statusGroupNames = z.infer<typeof statusGroupNamesSchema>

export const statusValueFilterSchema = z.union([z.object({
  equals: stringOrStringArraySchema,
}), z.object({
  does_not_equal: stringOrStringArraySchema,
}), z.object({
  group_equals: statusGroupNamesSchema,
}), z.object({
  group_does_not_equal: statusGroupNamesSchema,
})]).describe("The group operators match status groups instead of options. They require the `Notion-Beta: status-group-filters-2026-10-06` header.")
export type statusValueFilter = z.infer<typeof statusValueFilterSchema>

export const statusPropertyFilterSchema = z.union([statusValueFilterSchema, existencePropertyFilterSchema])
export type statusPropertyFilter = z.infer<typeof statusPropertyFilterSchema>

export const relativeDateValueSchema = z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"])
export type relativeDateValue = z.infer<typeof relativeDateValueSchema>

export const dateOrRelativeDateSchema = z.union([z.string().date(), relativeDateValueSchema])
export type dateOrRelativeDate = z.infer<typeof dateOrRelativeDateSchema>

export const emptyObjectSchema = z.object({})
export type emptyObject = z.infer<typeof emptyObjectSchema>

export const datePropertyFilterSchema = z.union([z.union([z.object({
  equals: dateOrRelativeDateSchema,
}), z.object({
  before: dateOrRelativeDateSchema,
}), z.object({
  after: dateOrRelativeDateSchema,
}), z.object({
  on_or_before: dateOrRelativeDateSchema,
}), z.object({
  on_or_after: dateOrRelativeDateSchema,
}), z.object({
  this_week: emptyObjectSchema,
}), z.object({
  past_week: emptyObjectSchema,
}), z.object({
  past_month: emptyObjectSchema,
}), z.object({
  past_year: emptyObjectSchema,
}), z.object({
  next_week: emptyObjectSchema,
}), z.object({
  next_month: emptyObjectSchema,
}), z.object({
  next_year: emptyObjectSchema,
})]), existencePropertyFilterSchema])
export type datePropertyFilter = z.infer<typeof datePropertyFilterSchema>

export const idRequestSchema = z.string()
export type idRequest = z.infer<typeof idRequestSchema>

export const personIdOrMeSchema = z.union([idRequestSchema, z.literal("me")])
export type personIdOrMe = z.infer<typeof personIdOrMeSchema>

export const peoplePropertyFilterSchema = z.union([z.union([z.object({
  contains: personIdOrMeSchema,
}), z.object({
  does_not_contain: personIdOrMeSchema,
})]), existencePropertyFilterSchema])
export type peoplePropertyFilter = z.infer<typeof peoplePropertyFilterSchema>

export const relationPropertyFilterSchema = z.union([z.union([z.object({
  contains: idRequestSchema,
}), z.object({
  does_not_contain: idRequestSchema,
})]), existencePropertyFilterSchema])
export type relationPropertyFilter = z.infer<typeof relationPropertyFilterSchema>

export const formulaPropertyFilterSchema = z.union([z.object({
  string: textPropertyFilterSchema,
}), z.object({
  checkbox: checkboxPropertyFilterSchema,
}), z.object({
  number: numberPropertyFilterSchema,
}), z.object({
  date: datePropertyFilterSchema,
})]).meta({ id: 'formulaPropertyFilter' })
export type formulaPropertyFilter = z.infer<typeof formulaPropertyFilterSchema>

export const rollupSubfilterPropertyFilterSchema = z.union([z.object({
  rich_text: textPropertyFilterSchema,
}), z.object({
  number: numberPropertyFilterSchema,
}), z.object({
  checkbox: checkboxPropertyFilterSchema,
}), z.object({
  select: selectPropertyFilterSchema,
}), z.object({
  multi_select: multiSelectPropertyFilterSchema,
}), z.object({
  relation: relationPropertyFilterSchema,
}), z.object({
  date: datePropertyFilterSchema,
}), z.object({
  people: peoplePropertyFilterSchema,
}), z.object({
  files: existencePropertyFilterSchema,
}), z.object({
  status: statusPropertyFilterSchema,
})]).meta({ id: 'rollupSubfilterPropertyFilter' })
export type rollupSubfilterPropertyFilter = z.infer<typeof rollupSubfilterPropertyFilterSchema>

export const rollupPropertyFilterSchema = z.union([z.object({
  any: rollupSubfilterPropertyFilterSchema,
}), z.object({
  none: rollupSubfilterPropertyFilterSchema,
}), z.object({
  every: rollupSubfilterPropertyFilterSchema,
}), z.object({
  date: datePropertyFilterSchema,
}), z.object({
  number: numberPropertyFilterSchema,
})]).meta({ id: 'rollupPropertyFilter' })
export type rollupPropertyFilter = z.infer<typeof rollupPropertyFilterSchema>

export const verificationPropertyStatusFilterSchema = z.object({
  status: z.enum(["verified", "expired", "none"]),
})
export type verificationPropertyStatusFilter = z.infer<typeof verificationPropertyStatusFilterSchema>

export const verificationPropertyDoesNotEqualFilterSchema = z.object({
  does_not_equal: z.enum(["verified", "expired", "none"]),
})
export type verificationPropertyDoesNotEqualFilter = z.infer<typeof verificationPropertyDoesNotEqualFilterSchema>

const _propertyFilterSchema = z.union([z.object({
  title: textPropertyFilterSchema,
  property: z.string(),
  type: z.literal("title").optional(),
}), z.object({
  rich_text: textPropertyFilterSchema,
  property: z.string(),
  type: z.literal("rich_text").optional(),
}), z.object({
  number: numberPropertyFilterSchema,
  property: z.string(),
  type: z.literal("number").optional(),
}), z.object({
  checkbox: checkboxPropertyFilterSchema,
  property: z.string(),
  type: z.literal("checkbox").optional(),
}), z.object({
  select: selectPropertyFilterSchema,
  property: z.string(),
  type: z.literal("select").optional(),
}), z.object({
  multi_select: multiSelectPropertyFilterSchema,
  property: z.string(),
  type: z.literal("multi_select").optional(),
}), z.object({
  status: statusPropertyFilterSchema,
  property: z.string(),
  type: z.literal("status").optional(),
}), z.object({
  date: datePropertyFilterSchema,
  property: z.string(),
  type: z.literal("date").optional(),
}), z.object({
  people: peoplePropertyFilterSchema,
  property: z.string(),
  type: z.literal("people").optional(),
}), z.object({
  files: existencePropertyFilterSchema,
  property: z.string(),
  type: z.literal("files").optional(),
}), z.object({
  url: textPropertyFilterSchema,
  property: z.string(),
  type: z.literal("url").optional(),
}), z.object({
  email: textPropertyFilterSchema,
  property: z.string(),
  type: z.literal("email").optional(),
}), z.object({
  phone_number: textPropertyFilterSchema,
  property: z.string(),
  type: z.literal("phone_number").optional(),
}), z.object({
  relation: relationPropertyFilterSchema,
  property: z.string(),
  type: z.literal("relation").optional(),
}), z.object({
  created_by: peoplePropertyFilterSchema,
  property: z.string(),
  type: z.literal("created_by").optional(),
}), z.object({
  created_time: datePropertyFilterSchema,
  property: z.string(),
  type: z.literal("created_time").optional(),
}), z.object({
  last_edited_by: peoplePropertyFilterSchema,
  property: z.string(),
  type: z.literal("last_edited_by").optional(),
}), z.object({
  last_edited_time: datePropertyFilterSchema,
  property: z.string(),
  type: z.literal("last_edited_time").optional(),
}), z.object({
  formula: formulaPropertyFilterSchema,
  property: z.string(),
  type: z.literal("formula").optional(),
}), z.object({
  unique_id: numberPropertyFilterSchema,
  property: z.string(),
  type: z.literal("unique_id").optional(),
}), z.object({
  rollup: rollupPropertyFilterSchema,
  property: z.string(),
  type: z.literal("rollup").optional(),
}), z.object({
  verification: z.union([verificationPropertyStatusFilterSchema, verificationPropertyDoesNotEqualFilterSchema]),
  property: z.string(),
  type: z.literal("verification").optional(),
})]).meta({ id: 'propertyFilter' })

export const propertyFilterSchema: z.ZodType<any> = _propertyFilterSchema
export type propertyFilter = z.infer<typeof propertyFilterSchema>

export const timestampCreatedTimeFilterSchema = z.object({
  created_time: datePropertyFilterSchema,
  timestamp: z.literal("created_time"),
  type: z.literal("created_time").optional(),
})
export type timestampCreatedTimeFilter = z.infer<typeof timestampCreatedTimeFilterSchema>

export const timestampLastEditedTimeFilterSchema = z.object({
  last_edited_time: datePropertyFilterSchema,
  timestamp: z.literal("last_edited_time"),
  type: z.literal("last_edited_time").optional(),
})
export type timestampLastEditedTimeFilter = z.infer<typeof timestampLastEditedTimeFilterSchema>

export const timestampFilterSchema = z.union([timestampCreatedTimeFilterSchema, timestampLastEditedTimeFilterSchema]).meta({ id: 'timestampFilter' })
export type timestampFilter = z.infer<typeof timestampFilterSchema>

export const propertyOrTimestampFilterSchema = z.union([propertyFilterSchema, timestampFilterSchema]).meta({ id: 'propertyOrTimestampFilter' })
export type propertyOrTimestampFilter = z.infer<typeof propertyOrTimestampFilterSchema>

export const propertyOrTimestampFilterArraySchema = z.array(propertyOrTimestampFilterSchema).max(100).meta({ id: 'propertyOrTimestampFilterArray' })
export type propertyOrTimestampFilterArray = z.infer<typeof propertyOrTimestampFilterArraySchema>

export const groupFilterOperatorArraySchema = z.array(z.union([propertyOrTimestampFilterSchema, z.union([z.object({
  or: propertyOrTimestampFilterArraySchema,
}), z.object({
  and: propertyOrTimestampFilterArraySchema,
})])])).max(100).meta({ id: 'groupFilterOperatorArray' })
export type groupFilterOperatorArray = z.infer<typeof groupFilterOperatorArraySchema>

export const viewFilterRequestSchema = z.union([z.union([z.object({
  or: groupFilterOperatorArraySchema,
}), z.object({
  and: groupFilterOperatorArraySchema,
})]), propertyFilterSchema, timestampFilterSchema]).describe("A property filter, timestamp filter, or compound and/or filter.").meta({ id: 'viewFilterRequest' })
export type viewFilterRequest = z.infer<typeof viewFilterRequestSchema>

export const selectGroupByConfigResponseSchema = z.object({
  type: z.enum(["select", "multi_select"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type selectGroupByConfigResponse = z.infer<typeof selectGroupByConfigResponseSchema>

export const statusGroupByConfigResponseSchema = z.object({
  type: z.literal("status").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  group_by: z.enum(["group", "option"]).describe("How to group status values. \"group\" groups by status group (To Do/In Progress/Done), \"option\" groups by individual option."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type statusGroupByConfigResponse = z.infer<typeof statusGroupByConfigResponseSchema>

export const personGroupByConfigResponseSchema = z.object({
  type: z.enum(["person", "created_by", "last_edited_by"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups (only manual supported)."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type personGroupByConfigResponse = z.infer<typeof personGroupByConfigResponseSchema>

export const relationGroupByConfigResponseSchema = z.object({
  type: z.literal("relation").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type relationGroupByConfigResponse = z.infer<typeof relationGroupByConfigResponseSchema>

export const dateGroupByConfigResponseSchema = z.object({
  type: z.enum(["date", "created_time", "last_edited_time"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  group_by: z.enum(["relative", "day", "week", "month", "year"]).describe("Granularity for date grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups (no manual sort for dates)."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
  start_day_of_week: z.union([z.literal(0), z.literal(1)]).optional().describe("Start day of week for week grouping (0 = Sunday, 1 = Monday)."),
})
export type dateGroupByConfigResponse = z.infer<typeof dateGroupByConfigResponseSchema>

export const textGroupByConfigResponseSchema = z.object({
  type: z.enum(["text", "title", "url", "email", "phone_number"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  group_by: z.enum(["exact", "alphabet_prefix"]).describe("How to group text values. \"exact\" = exact match, \"alphabet_prefix\" = first letter."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type textGroupByConfigResponse = z.infer<typeof textGroupByConfigResponseSchema>

export const numberGroupByConfigResponseSchema = z.object({
  type: z.literal("number").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups (ascending or descending only)."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
  group_by: z.enum(["unique", "range"]).optional().describe("How numbers are grouped. \"unique\" puts each value in its own group. \"range\" puts values in buckets set by range_start, range_end, and range_size."),
  range_start: z.number().optional().describe("Start of the range for number grouping buckets."),
  range_end: z.number().optional().describe("End of the range for number grouping buckets."),
  range_size: z.number().gt(0).optional().describe("Size of each bucket in number grouping. Always greater than 0."),
})
export type numberGroupByConfigResponse = z.infer<typeof numberGroupByConfigResponseSchema>

export const checkboxGroupByConfigResponseSchema = z.object({
  type: z.literal("checkbox").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups (only manual for checkbox)."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type checkboxGroupByConfigResponse = z.infer<typeof checkboxGroupByConfigResponseSchema>

export const formulaDateSubGroupByResponseSchema = z.object({
  type: z.literal("date").describe("The formula result type for grouping."),
  group_by: z.enum(["relative", "day", "week", "month", "year"]).describe("Granularity for date grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  start_day_of_week: z.union([z.literal(0), z.literal(1)]).optional().describe("Start day of week for week grouping (0 = Sunday, 1 = Monday)."),
})
export type formulaDateSubGroupByResponse = z.infer<typeof formulaDateSubGroupByResponseSchema>

export const formulaTextSubGroupByResponseSchema = z.object({
  type: z.literal("text").describe("The formula result type for grouping."),
  group_by: z.enum(["exact", "alphabet_prefix"]).describe("How to group text values. \"exact\" = exact match, \"alphabet_prefix\" = first letter."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
})
export type formulaTextSubGroupByResponse = z.infer<typeof formulaTextSubGroupByResponseSchema>

export const formulaNumberSubGroupByResponseSchema = z.object({
  type: z.literal("number").describe("The formula result type for grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups (ascending or descending only)."),
  group_by: z.enum(["unique", "range"]).optional().describe("How numbers are grouped. \"unique\" puts each value in its own group. \"range\" puts values in buckets set by range_start, range_end, and range_size."),
  range_start: z.number().optional().describe("Start of the range for number grouping buckets."),
  range_end: z.number().optional().describe("End of the range for number grouping buckets."),
  range_size: z.number().gt(0).optional().describe("Size of each bucket in number grouping. Always greater than 0."),
})
export type formulaNumberSubGroupByResponse = z.infer<typeof formulaNumberSubGroupByResponseSchema>

export const formulaCheckboxSubGroupByResponseSchema = z.object({
  type: z.literal("checkbox").describe("The formula result type for grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups (only manual for checkbox)."),
})
export type formulaCheckboxSubGroupByResponse = z.infer<typeof formulaCheckboxSubGroupByResponseSchema>

export const formulaGroupByConfigResponseSchema = z.object({
  type: z.literal("formula").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID of the formula to group by."),
  group_by: z.union([formulaDateSubGroupByResponseSchema, formulaTextSubGroupByResponseSchema, formulaNumberSubGroupByResponseSchema, formulaCheckboxSubGroupByResponseSchema]).describe("Sub-group-by configuration based on the formula result type."),
  property_name: z.string().optional().describe("Property name (convenience field)."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type formulaGroupByConfigResponse = z.infer<typeof formulaGroupByConfigResponseSchema>

export const tableViewConfigResponseSchema = z.object({
  type: z.literal("table").describe("The view configuration type."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Columns/properties visible in the table view."),
  group_by: z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).optional().describe("Vertical (row) grouping configuration."),
  subtasks: z.object({
    property_id: z.string().optional().describe("Relation property ID used for parent-child nesting."),
    display_mode: z.enum(["show", "hidden", "flattened", "disabled"]).optional().describe("How sub-items are displayed. \"show\" renders hierarchically with toggles, \"hidden\" shows parents with a count, \"flattened\" shows sub-items with a parent indicator, \"disabled\" turns off sub-item rendering."),
    filter_scope: z.enum(["parents", "parents_and_subitems", "subitems"]).optional().describe("Which items are included when filtering. \"parents\" includes parent items only, \"parents_and_subitems\" includes both, \"subitems\" includes sub-items only."),
    toggle_column_id: z.string().optional().describe("Property ID of the column showing the sub-item expand/collapse toggle."),
  }).optional().describe("Sub-item (subtask) display configuration."),
  wrap_cells: z.boolean().optional().describe("Whether to wrap cell content by default."),
  frozen_column_index: z.number().int().min(-1).optional().describe("Index of the last frozen column. Columns up to and including this index are frozen. -1 means no columns are frozen."),
  show_vertical_lines: z.boolean().optional().describe("Whether to show vertical lines between columns."),
}).meta({ id: 'tableViewConfigResponse' })
export type tableViewConfigResponse = z.infer<typeof tableViewConfigResponseSchema>

export const boardViewConfigResponseSchema = z.object({
  type: z.literal("board").describe("The view configuration type."),
  group_by: z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).describe("Column (horizontal) grouping - required for board view."),
  sub_group_by: z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).optional().describe("Sub-grouping (vertical swimlanes within columns)."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display on each card."),
  cover: z.object({
    type: z.enum(["page_cover", "page_content", "page_content_first", "property"]).describe("Source of the cover image."),
    property_id: z.string().optional().describe("Property ID when type is \"property\"."),
  }).optional().describe("Card cover/preview image configuration."),
  cover_size: z.enum(["small", "medium", "large"]).optional().describe("Cover image size."),
  cover_aspect: z.enum(["contain", "cover"]).optional().describe("Cover image aspect ratio."),
  card_layout: z.enum(["list", "compact"]).optional().describe("Card layout mode (list shows all properties, compact shows inline)."),
}).meta({ id: 'boardViewConfigResponse' })
export type boardViewConfigResponse = z.infer<typeof boardViewConfigResponseSchema>

export const calendarViewConfigResponseSchema = z.object({
  type: z.literal("calendar").describe("The view configuration type."),
  date_property_id: z.string().describe("Date property used to position items on the calendar - required."),
  date_property_name: z.string().optional().describe("Date property name (convenience field)."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display on calendar event cards."),
  view_range: z.enum(["week", "month"]).optional().describe("Calendar view range."),
  show_weekends: z.boolean().optional().describe("Whether to show weekend days."),
})
export type calendarViewConfigResponse = z.infer<typeof calendarViewConfigResponseSchema>

export const timelineViewConfigResponseSchema = z.object({
  type: z.literal("timeline").describe("The view configuration type."),
  date_property_id: z.string().describe("Start date property - required."),
  date_property_name: z.string().optional().describe("Start date property name (convenience field)."),
  end_date_property_id: z.string().optional().describe("End date property (optional, for items that span a range)."),
  end_date_property_name: z.string().optional().describe("End date property name (convenience field)."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display on timeline items."),
  group_by: z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).optional().describe("Grouping configuration."),
  show_table: z.boolean().optional().describe("Whether to show the table panel alongside the timeline."),
  table_properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display in the table panel (when show_table is true)."),
  preference: z.object({
    zoom_level: z.enum(["hours", "day", "week", "bi_week", "month", "quarter", "year", "5_years"]).describe("Zoom level for the timeline."),
    center_timestamp: z.number().int().min(0).optional().describe("Center timestamp for the timeline view (Unix timestamp in ms)."),
  }).optional().describe("Timeline zoom/preference state."),
  arrows_by: z.object({
    property_id: z.string().nullable().optional().describe("Relation property ID used for dependency arrows."),
  }).optional().describe("Dependency arrows configuration."),
  color_by: z.boolean().optional().describe("Whether to color-code items by property."),
}).meta({ id: 'timelineViewConfigResponse' })
export type timelineViewConfigResponse = z.infer<typeof timelineViewConfigResponseSchema>

export const galleryViewConfigResponseSchema = z.object({
  type: z.literal("gallery").describe("The view configuration type."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display on gallery cards."),
  group_by: z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).optional().describe("Grouping configuration."),
  cover: z.object({
    type: z.enum(["page_cover", "page_content", "page_content_first", "property"]).describe("Source of the cover image."),
    property_id: z.string().optional().describe("Property ID when type is \"property\"."),
  }).optional().describe("Card cover/preview image configuration."),
  cover_size: z.enum(["small", "medium", "large"]).optional().describe("Cover image size."),
  cover_aspect: z.enum(["contain", "cover"]).optional().describe("Cover image aspect ratio."),
  card_layout: z.enum(["list", "compact"]).optional().describe("Card layout mode (list shows all properties, compact shows inline)."),
}).meta({ id: 'galleryViewConfigResponse' })
export type galleryViewConfigResponse = z.infer<typeof galleryViewConfigResponseSchema>

export const listViewConfigResponseSchema = z.object({
  type: z.literal("list").describe("The view configuration type."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display in list items."),
  group_by: z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).optional().describe("Grouping configuration."),
}).meta({ id: 'listViewConfigResponse' })
export type listViewConfigResponse = z.infer<typeof listViewConfigResponseSchema>

export const mapViewConfigResponseSchema = z.object({
  type: z.literal("map").describe("The view configuration type."),
  height: z.enum(["small", "medium", "large", "extra_large"]).optional().describe("Map display height."),
  map_by: z.string().optional().describe("Property ID of the location property used to position items on the map."),
  map_by_property_name: z.string().optional().describe("Map-by property name (convenience field)."),
  properties: z.array(viewPropertyConfigResponseSchema).max(100).optional().describe("Properties to display on map pin cards."),
})
export type mapViewConfigResponse = z.infer<typeof mapViewConfigResponseSchema>

export const formViewConfigResponseSchema = z.object({
  type: z.literal("form").describe("The view configuration type."),
  is_form_closed: z.boolean().optional().describe("Whether the form is closed for submissions."),
  anonymous_submissions: z.boolean().optional().describe("Whether anonymous (non-logged-in) submissions are allowed."),
  submission_permissions: z.enum(["none", "comment_only", "reader", "read_and_write", "editor"]).optional().describe("Permission level granted to the submitter on the created page after form submission."),
})
export type formViewConfigResponse = z.infer<typeof formViewConfigResponseSchema>

export const groupByConfigResponseSchema = z.union([selectGroupByConfigResponseSchema, statusGroupByConfigResponseSchema, personGroupByConfigResponseSchema, relationGroupByConfigResponseSchema, dateGroupByConfigResponseSchema, textGroupByConfigResponseSchema, numberGroupByConfigResponseSchema, checkboxGroupByConfigResponseSchema, formulaGroupByConfigResponseSchema]).describe("Group-by configuration based on property type.").meta({ id: 'groupByConfigResponse' })
export type groupByConfigResponse = z.infer<typeof groupByConfigResponseSchema>

export const chartAggregationResponseSchema = z.object({
  aggregator: z.enum(["count", "count_values", "sum", "average", "median", "min", "max", "range", "unique", "empty", "not_empty", "percent_empty", "percent_not_empty", "checked", "unchecked", "percent_checked", "percent_unchecked", "earliest_date", "latest_date", "date_range"]).describe("The aggregation operator. \"count\" counts all rows and does not require a property_id. All other operators require a property_id."),
  property_id: z.string().optional().describe("The property to aggregate on. Required for all operators except \"count\"."),
})
export type chartAggregationResponse = z.infer<typeof chartAggregationResponseSchema>

export const chartReferenceLineResponseSchema = z.object({
  id: z.string().describe("Unique identifier for the reference line."),
  value: z.number().describe("The y-axis value where the reference line is drawn."),
  label: z.string().describe("Label displayed alongside the reference line."),
  color: z.enum(["gray", "lightgray", "brown", "yellow", "orange", "green", "blue", "purple", "pink", "red"]).describe("Color of the reference line."),
  dash_style: z.enum(["solid", "dash"]).describe("Line style: \"solid\" for a continuous line, \"dash\" for a dashed line."),
})
export type chartReferenceLineResponse = z.infer<typeof chartReferenceLineResponseSchema>

export const chartViewConfigResponseSchema = z.object({
  type: z.literal("chart").describe("The view configuration type."),
  chart_type: z.enum(["column", "bar", "line", "donut", "number"]).describe("The chart type: column (vertical bars), bar (horizontal bars), line, donut, or number (single value display)."),
  x_axis: groupByConfigResponseSchema.nullable().optional().describe("X-axis grouping configuration for column/bar/line/donut charts using grouped data. Null when using results (raw property values) mode."),
  y_axis: chartAggregationResponseSchema.nullable().optional().describe("Y-axis aggregation for column/bar/line/donut charts using grouped data. Null when using results mode."),
  x_axis_property_id: z.string().optional().describe("Property ID for the x-axis name values when using results (raw property values) mode."),
  y_axis_property_id: z.string().optional().describe("Property ID for the y-axis numeric values when using results (raw property values) mode."),
  value: z.object({
    aggregator: z.enum(["count", "count_values", "sum", "average", "median", "min", "max", "range", "unique", "empty", "not_empty", "percent_empty", "percent_not_empty", "checked", "unchecked", "percent_checked", "percent_unchecked", "earliest_date", "latest_date", "date_range"]).describe("The aggregation operator. \"count\" counts all rows and does not require a property_id. All other operators require a property_id."),
    property_id: z.string().optional().describe("The property to aggregate on. Required for all operators except \"count\"."),
  }).optional().describe("Aggregation configuration for number charts (single value display)."),
  sort: z.enum(["manual", "x_ascending", "x_descending", "y_ascending", "y_descending"]).optional().describe("Sort order for chart data."),
  color_theme: z.enum(["gray", "blue", "yellow", "green", "purple", "teal", "orange", "pink", "red", "auto", "colorful"]).optional().describe("Color theme for the chart."),
  height: z.enum(["small", "medium", "large", "extra_large"]).optional().describe("Chart height."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups with no data on the x-axis."),
  legend_position: z.enum(["off", "bottom", "side"]).optional().describe("Legend display position. \"off\" hides the legend."),
  show_data_labels: z.boolean().optional().describe("Whether to show data value labels on chart elements."),
  axis_labels: z.enum(["none", "x_axis", "y_axis", "both"]).optional().describe("Which axis labels to display."),
  grid_lines: z.enum(["none", "horizontal", "vertical", "both"]).optional().describe("Which grid lines to display."),
  cumulative: z.boolean().optional().describe("Whether to show cumulative values (line charts only)."),
  smooth_line: z.boolean().optional().describe("Whether to use smooth curves (line charts only)."),
  hide_line_fill_area: z.boolean().optional().describe("Whether to hide the shaded area under the line (line charts only)."),
  group_style: z.enum(["normal", "percent", "side_by_side"]).optional().describe("How grouped/stacked bars are displayed. \"normal\" stacks values, \"percent\" normalizes to 100%, \"side_by_side\" places bars next to each other."),
  y_axis_min: z.number().nullable().optional().describe("Custom minimum value for the y-axis. Null clears the override."),
  y_axis_max: z.number().nullable().optional().describe("Custom maximum value for the y-axis. Null clears the override."),
  donut_labels: z.enum(["none", "value", "name", "name_and_value"]).optional().describe("What to display on donut chart slices."),
  hide_title: z.boolean().optional().describe("Whether to hide the title label (number charts only)."),
  stack_by: groupByConfigResponseSchema.nullable().optional().describe("Stack-by grouping configuration for stacked/grouped bar charts (column/bar/line only). Null when not stacked."),
  reference_lines: z.array(chartReferenceLineResponseSchema).nullable().optional().describe("Reference lines drawn on the chart. Null when no reference lines are configured."),
  caption: z.string().nullable().optional().describe("Text caption displayed below the chart. Null when no caption is shown."),
  color_by_value: z.boolean().optional().describe("Whether chart elements are colored by their numeric value (gradient coloring)."),
}).meta({ id: 'chartViewConfigResponse' })
export type chartViewConfigResponse = z.infer<typeof chartViewConfigResponseSchema>

export const dashboardWidgetResponseSchema = z.object({
  id: z.string().describe("The ID of this widget module."),
  view_id: z.string().describe("The ID of the collection view rendered by this widget."),
  width: z.number().int().optional().describe("Width of the widget in a 12-column grid (1-12). 12 means full width."),
  row_index: z.number().int().optional().describe("The 0-based index of the row this widget belongs to. Widgets in the same row share the same row_index."),
})
export type dashboardWidgetResponse = z.infer<typeof dashboardWidgetResponseSchema>

export const dashboardRowResponseSchema = z.object({
  id: z.string().describe("The ID of this row module."),
  widgets: z.array(dashboardWidgetResponseSchema).max(100).describe("The widget modules within this row."),
  height: z.number().int().optional().describe("Fixed height of the row in pixels."),
})
export type dashboardRowResponse = z.infer<typeof dashboardRowResponseSchema>

export const dashboardViewConfigResponseSchema = z.object({
  type: z.literal("dashboard").describe("The view configuration type."),
  rows: z.array(dashboardRowResponseSchema).max(100).describe("The rows that make up the dashboard layout. Each row contains one or more widget modules."),
})
export type dashboardViewConfigResponse = z.infer<typeof dashboardViewConfigResponseSchema>

const _viewConfigResponseSchema = z.union([tableViewConfigResponseSchema, boardViewConfigResponseSchema, calendarViewConfigResponseSchema, timelineViewConfigResponseSchema, galleryViewConfigResponseSchema, listViewConfigResponseSchema, mapViewConfigResponseSchema, formViewConfigResponseSchema, chartViewConfigResponseSchema, dashboardViewConfigResponseSchema]).describe("View configuration, typed by view type (table, board, calendar, etc.).").meta({ id: 'viewConfigResponse' })

export const viewConfigResponseSchema: z.ZodType<any> = _viewConfigResponseSchema
export type viewConfigResponse = z.infer<typeof viewConfigResponseSchema>

export const textRequestSchema = z.string().min(1).max(2000)
export type textRequest = z.infer<typeof textRequestSchema>

export const apiColorSchema = z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`")
export type apiColor = z.infer<typeof apiColorSchema>

export const richTextItemResponseCommonSchema = z.object({
  plain_text: z.string().describe("The plain text content of the rich text object, without any styling."),
  href: z.string().nullable().describe("A URL that the rich text object links to or mentions."),
  annotations: z.object({
    bold: z.boolean(),
    italic: z.boolean(),
    strikethrough: z.boolean(),
    underline: z.boolean(),
    code: z.boolean(),
    color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }).describe("All rich text objects contain an annotations object that sets the styling for the rich text."),
})
export type richTextItemResponseCommon = z.infer<typeof richTextItemResponseCommonSchema>

export const textRichTextItemResponseSchema = z.object({
  type: z.literal("text").describe("Always `text`"),
  text: z.object({
    content: z.string().max(2000).describe("The actual text content of the text."),
    link: z.object({
      url: z.string().describe("The URL of the link."),
    }).nullable().describe("An object with information about any inline link in this text, if included."),
  }).describe("If a rich text object's type value is `text`, then the corresponding text field contains an object including the text content and any inline link."),
})
export type textRichTextItemResponse = z.infer<typeof textRichTextItemResponseSchema>

export const idResponseSchema = z.string().uuid()
export type idResponse = z.infer<typeof idResponseSchema>

export const partialUserObjectResponseSchema = z.object({
  id: idResponseSchema,
  object: z.literal("user").describe("Always `user`"),
})
export type partialUserObjectResponse = z.infer<typeof partialUserObjectResponseSchema>

export const userObjectResponseCommonSchema = z.object({
  id: z.string().uuid().describe("The ID of the user."),
  object: z.literal("user").describe("The user object type name."),
  name: z.string().nullable().describe("The name of the user."),
  avatar_url: z.string().nullable().describe("The avatar URL of the user."),
  agent_id: z.string().uuid().optional().describe("The ID of the Custom Agent this bot acts for. Only present when the user is a Custom Agent's bot."),
})
export type userObjectResponseCommon = z.infer<typeof userObjectResponseCommonSchema>

export const personUserObjectResponseSchema = z.object({
  type: z.literal("person").describe("Indicates this user is a person."),
  person: z.object({
    email: z.string().optional().describe("The email of the person."),
    email_verified: z.boolean().optional().describe("Whether the person's email is verified."),
  }).describe("Details about the person, when the `type` of the user is `person`."),
})
export type personUserObjectResponse = z.infer<typeof personUserObjectResponseSchema>

export const botInfoResponseSchema = z.object({
  owner: z.union([z.object({
    type: z.literal("user").describe("Always `user`"),
    user: z.union([z.object({
      id: z.string().uuid().describe("The ID of the user."),
      object: z.literal("user").describe("The user object type name."),
      name: z.string().nullable().describe("The name of the user."),
      avatar_url: z.string().nullable().describe("The avatar URL of the user."),
      type: z.literal("person").describe("The type of the user."),
      person: z.object({
        email: z.string().optional().describe("The email of the person."),
        email_verified: z.boolean().optional().describe("Whether the person's email is verified."),
      }).describe("The person info of the user."),
    }), partialUserObjectResponseSchema]).describe("Details about the owner of the bot, when the `type` of the owner is `user`. This means the bot is for a integration."),
  }), z.object({
    type: z.literal("workspace").describe("Always `workspace`"),
    workspace: z.literal(true).describe("Details about the owner of the bot, when the `type` of the owner is `workspace`. This means the bot is for an internal integration."),
  })]).describe("Details about the owner of the bot."),
  workspace_id: z.string().describe("The ID of the bot's workspace."),
  workspace_limits: z.object({
    max_file_upload_size_in_bytes: z.number().int().min(0).describe("The maximum allowable size of a file upload, in bytes"),
  }).describe("Limits and restrictions that apply to the bot's workspace"),
  workspace_name: z.string().nullable().describe("The name of the bot's workspace."),
})
export type botInfoResponse = z.infer<typeof botInfoResponseSchema>

export const botUserObjectResponseSchema = z.object({
  type: z.literal("bot").describe("Indicates this user is a bot."),
  bot: z.union([emptyObjectSchema, botInfoResponseSchema]).describe("Details about the bot, when the `type` of the user is `bot`."),
})
export type botUserObjectResponse = z.infer<typeof botUserObjectResponseSchema>

export const userObjectResponseSchema = z.union([userObjectResponseCommonSchema.merge(personUserObjectResponseSchema), userObjectResponseCommonSchema.merge(botUserObjectResponseSchema)])
export type userObjectResponse = z.infer<typeof userObjectResponseSchema>

export const timeZoneRequestSchema = z.string()
export type timeZoneRequest = z.infer<typeof timeZoneRequestSchema>

export const templateMentionDateTemplateMentionResponseSchema = z.object({
  type: z.literal("template_mention_date").describe("Always `template_mention_date`"),
  template_mention_date: z.enum(["today", "now"]).describe("The date of the template mention."),
})
export type templateMentionDateTemplateMentionResponse = z.infer<typeof templateMentionDateTemplateMentionResponseSchema>

export const templateMentionUserTemplateMentionResponseSchema = z.object({
  type: z.literal("template_mention_user").describe("Always `template_mention_user`"),
  template_mention_user: z.literal("me").describe("The user of the template mention."),
})
export type templateMentionUserTemplateMentionResponse = z.infer<typeof templateMentionUserTemplateMentionResponseSchema>

export const mentionRichTextItemResponseSchema = z.object({
  type: z.literal("mention").describe("Always `mention`"),
  mention: z.union([z.object({
    type: z.literal("user").describe("Always `user`"),
    user: z.union([partialUserObjectResponseSchema, userObjectResponseSchema]).describe("Details of the user mention."),
  }), z.object({
    type: z.literal("date").describe("Always `date`"),
    date: z.object({
      start: z.string().date().describe("The start date of the date object."),
      end: z.string().date().nullable().describe("The end date of the date object, if any."),
      time_zone: timeZoneRequestSchema.nullable().describe("The time zone of the date object."),
    }).describe("Details of the date mention."),
  }), z.object({
    type: z.literal("link_preview").describe("Always `link_preview`"),
    link_preview: z.object({
      url: z.string().describe("The URL of the link preview mention."),
    }).describe("Details of the link preview mention."),
  }), z.object({
    type: z.literal("link_mention").describe("Always `link_mention`"),
    link_mention: z.object({
      href: z.string().describe("The href of the link mention."),
      title: z.string().optional().describe("The title of the link."),
      description: z.string().optional().describe("The description of the link."),
      link_author: z.string().optional().describe("The author of the link."),
      link_provider: z.string().optional().describe("The provider of the link."),
      thumbnail_url: z.string().optional().describe("The thumbnail URL of the link."),
      icon_url: z.string().optional().describe("The icon URL of the link."),
      iframe_url: z.string().optional().describe("The iframe URL of the link."),
      height: z.number().int().optional().describe("The height of the link preview iframe."),
      padding: z.number().int().optional().describe("The padding of the link preview iframe."),
      padding_top: z.number().int().optional().describe("The top padding of the link preview iframe."),
    }).describe("Details of the link mention."),
  }), z.object({
    type: z.literal("page").describe("Always `page`"),
    page: z.object({
      id: z.string().uuid().describe("The ID of the page in the mention."),
    }).describe("Details of the page mention."),
  }), z.object({
    type: z.literal("database").describe("Always `database`"),
    database: z.object({
      id: z.string().uuid().describe("The ID of the database in the mention."),
    }).describe("Details of the database mention."),
  }), z.object({
    type: z.literal("template_mention").describe("Always `template_mention`"),
    template_mention: z.union([templateMentionDateTemplateMentionResponseSchema, templateMentionUserTemplateMentionResponseSchema]).describe("Details of the template mention."),
  }), z.object({
    type: z.literal("custom_emoji").describe("Always `custom_emoji`"),
    custom_emoji: z.object({
      id: z.string().uuid().describe("The ID of the custom emoji."),
      name: z.string().describe("The name of the custom emoji."),
      url: z.string().describe("The URL of the custom emoji."),
    }).describe("Details of the custom emoji mention."),
  })]).describe("Mention objects represent an inline mention of a database, date, link preview mention, page, template mention, or user. A mention is created in the Notion UI when a user types `@` followed by the name of the reference."),
}).meta({ id: 'mentionRichTextItemResponse' })
export type mentionRichTextItemResponse = z.infer<typeof mentionRichTextItemResponseSchema>

export const equationRichTextItemResponseSchema = z.object({
  type: z.literal("equation").describe("Always `equation`"),
  equation: z.object({
    expression: z.string().describe("A KaTeX compatible string."),
  }).describe("Notion supports inline LaTeX equations as rich text objects with a type value of `equation`."),
})
export type equationRichTextItemResponse = z.infer<typeof equationRichTextItemResponseSchema>

export const richTextItemResponseSchema = z.union([richTextItemResponseCommonSchema.merge(textRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(mentionRichTextItemResponseSchema), richTextItemResponseCommonSchema.merge(equationRichTextItemResponseSchema)]).meta({ id: 'richTextItemResponse' })
export type richTextItemResponse = z.infer<typeof richTextItemResponseSchema>

export const externalMediaContentWithFileAndCaptionResponseSchema = z.object({
  type: z.literal("external"),
  external: z.object({
    url: textRequestSchema,
  }),
  caption: z.array(richTextItemResponseSchema).max(100),
}).meta({ id: 'externalMediaContentWithFileAndCaptionResponse' })
export type externalMediaContentWithFileAndCaptionResponse = z.infer<typeof externalMediaContentWithFileAndCaptionResponseSchema>

export const internalFileResponseSchema = z.object({
  url: z.string().describe("The URL of the file."),
  expiry_time: z.string().datetime().describe("The time when the URL will expire."),
})
export type internalFileResponse = z.infer<typeof internalFileResponseSchema>

export const fileMediaContentWithFileAndCaptionResponseSchema = z.object({
  type: z.literal("file"),
  file: internalFileResponseSchema,
  caption: z.array(richTextItemResponseSchema).max(100),
}).meta({ id: 'fileMediaContentWithFileAndCaptionResponse' })
export type fileMediaContentWithFileAndCaptionResponse = z.infer<typeof fileMediaContentWithFileAndCaptionResponseSchema>

export const mediaContentWithFileAndCaptionResponseSchema = z.union([externalMediaContentWithFileAndCaptionResponseSchema, fileMediaContentWithFileAndCaptionResponseSchema]).meta({ id: 'mediaContentWithFileAndCaptionResponse' })
export type mediaContentWithFileAndCaptionResponse = z.infer<typeof mediaContentWithFileAndCaptionResponseSchema>

export const databaseParentResponseSchema = z.object({
  type: z.literal("database_id").describe("The parent type."),
  database_id: z.string().uuid().describe("The ID of the parent database."),
})
export type databaseParentResponse = z.infer<typeof databaseParentResponseSchema>

export const dataSourceParentResponseSchema = z.object({
  type: z.literal("data_source_id").describe("The parent type."),
  data_source_id: z.string().uuid().describe("The ID of the parent data source."),
  database_id: z.string().uuid().describe("The ID of the data source's parent database."),
})
export type dataSourceParentResponse = z.infer<typeof dataSourceParentResponseSchema>

export const pageIdParentForBlockBasedObjectResponseSchema = z.object({
  type: z.literal("page_id").describe("The parent type."),
  page_id: z.string().uuid().describe("The ID of the parent page."),
})
export type pageIdParentForBlockBasedObjectResponse = z.infer<typeof pageIdParentForBlockBasedObjectResponseSchema>

export const blockIdParentForBlockBasedObjectResponseSchema = z.object({
  type: z.literal("block_id").describe("The parent type."),
  block_id: z.string().uuid().describe("The ID of the parent block."),
})
export type blockIdParentForBlockBasedObjectResponse = z.infer<typeof blockIdParentForBlockBasedObjectResponseSchema>

export const agentIdParentForBlockBasedObjectResponseSchema = z.object({
  type: z.literal("agent_id").describe("The parent type."),
  agent_id: z.string().uuid().describe("The ID of the parent agent."),
})
export type agentIdParentForBlockBasedObjectResponse = z.infer<typeof agentIdParentForBlockBasedObjectResponseSchema>

export const parentForBlockBasedObjectResponseSchema = z.union([databaseParentResponseSchema, dataSourceParentResponseSchema, pageIdParentForBlockBasedObjectResponseSchema, blockIdParentForBlockBasedObjectResponseSchema, agentIdParentForBlockBasedObjectResponseSchema, workspaceParentForBlockBasedObjectResponseSchema])
export type parentForBlockBasedObjectResponse = z.infer<typeof parentForBlockBasedObjectResponseSchema>

export const videoBlockObjectResponseSchema = z.object({
  type: z.literal("video"),
  video: mediaContentWithFileAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'videoBlockObjectResponse' })
export type videoBlockObjectResponse = z.infer<typeof videoBlockObjectResponseSchema>

export const verificationPropertyUnverifiedResponseSchema = z.object({
  state: z.literal("unverified").describe("Always `unverified`"),
  date: z.null(),
  verified_by: z.null(),
})
export type verificationPropertyUnverifiedResponse = z.infer<typeof verificationPropertyUnverifiedResponseSchema>

export const dateResponseSchema = z.object({
  start: z.string().date().describe("The start date of the date object."),
  end: z.string().date().nullable().describe("The end date of the date object, if any."),
  time_zone: timeZoneRequestSchema.nullable().describe("The time zone of the date object."),
})
export type dateResponse = z.infer<typeof dateResponseSchema>

export const userValueResponseSchema = z.union([partialUserObjectResponseSchema, userObjectResponseSchema]).meta({ id: 'userValueResponse' })
export type userValueResponse = z.infer<typeof userValueResponseSchema>

export const verificationPropertyResponseSchema = z.object({
  state: z.enum(["verified", "expired"]).describe("One of: `verified`, `expired`"),
  date: dateResponseSchema.nullable(),
  verified_by: userValueResponseSchema.nullable(),
}).meta({ id: 'verificationPropertyResponse' })
export type verificationPropertyResponse = z.infer<typeof verificationPropertyResponseSchema>

export const verificationPropertyValueResponseSchema = z.union([verificationPropertyUnverifiedResponseSchema, verificationPropertyResponseSchema]).meta({ id: 'verificationPropertyValueResponse' })
export type verificationPropertyValueResponse = z.infer<typeof verificationPropertyValueResponseSchema>

export const verificationSimplePropertyValueResponseSchema = z.object({
  type: z.literal("verification").describe("Always `verification`"),
  verification: verificationPropertyValueResponseSchema.nullable(),
}).meta({ id: 'verificationSimplePropertyValueResponse' })
export type verificationSimplePropertyValueResponse = z.infer<typeof verificationSimplePropertyValueResponseSchema>

export const urlSimplePropertyValueResponseSchema = z.object({
  type: z.literal("url").describe("Always `url`"),
  url: z.string().nullable(),
})
export type urlSimplePropertyValueResponse = z.infer<typeof urlSimplePropertyValueResponseSchema>

export const urlDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("url").describe("Always `url`"),
  url: emptyObjectSchema,
})
export type urlDatabasePropertyConfigResponse = z.infer<typeof urlDatabasePropertyConfigResponseSchema>

export const unsupportedPartialRollupValueResponseSchema = z.object({
  type: z.literal("unsupported").describe("Always `unsupported`"),
  unsupported: emptyObjectSchema,
})
export type unsupportedPartialRollupValueResponse = z.infer<typeof unsupportedPartialRollupValueResponseSchema>

export const unsupportedFormulaPropertyValueResponseSchema = z.object({
  type: z.literal("unsupported").describe("Always `unsupported`"),
  unsupported: emptyObjectSchema,
})
export type unsupportedFormulaPropertyValueResponse = z.infer<typeof unsupportedFormulaPropertyValueResponseSchema>

export const unsupportedBlockObjectResponseSchema = z.object({
  type: z.literal("unsupported"),
  unsupported: z.object({
    block_type: z.string().describe("The underlying block type that is not currently supported by the Public API. Example values include: form, button, drive."),
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type unsupportedBlockObjectResponse = z.infer<typeof unsupportedBlockObjectResponseSchema>

export const uniqueIdPropertyValueResponseSchema = z.object({
  prefix: z.string().nullable(),
  number: z.number().nullable(),
})
export type uniqueIdPropertyValueResponse = z.infer<typeof uniqueIdPropertyValueResponseSchema>

export const uniqueIdSimplePropertyValueResponseSchema = z.object({
  type: z.literal("unique_id").describe("Always `unique_id`"),
  unique_id: uniqueIdPropertyValueResponseSchema,
})
export type uniqueIdSimplePropertyValueResponse = z.infer<typeof uniqueIdSimplePropertyValueResponseSchema>

export const uniqueIdDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("unique_id").describe("Always `unique_id`"),
  unique_id: z.object({
    prefix: z.string().nullable().describe("The prefix for the unique ID."),
  }),
})
export type uniqueIdDatabasePropertyConfigResponse = z.infer<typeof uniqueIdDatabasePropertyConfigResponseSchema>

export const transcriptionRecordingResponseSchema = z.object({
  start_time: z.string().datetime().optional(),
  end_time: z.string().datetime().optional(),
})
export type transcriptionRecordingResponse = z.infer<typeof transcriptionRecordingResponseSchema>

export const transcriptionChildrenResponseSchema = z.object({
  summary_block_id: idRequestSchema.optional(),
  notes_block_id: idRequestSchema.optional(),
  transcript_block_id: idRequestSchema.optional(),
})
export type transcriptionChildrenResponse = z.infer<typeof transcriptionChildrenResponseSchema>

export const transcriptionCalendarEventResponseSchema = z.object({
  start_time: z.string().datetime(),
  end_time: z.string().datetime(),
  event_id: z.string().optional(),
  attendees: z.array(idRequestSchema).max(100).optional(),
})
export type transcriptionCalendarEventResponse = z.infer<typeof transcriptionCalendarEventResponseSchema>

export const apiTranscriptionStatusSchema = z.enum(["transcription_not_started", "transcription_paused", "transcription_in_progress", "transcription_failed", "summary_in_progress", "notes_ready"])
export type apiTranscriptionStatus = z.infer<typeof apiTranscriptionStatusSchema>

export const transcriptionBlockResponseSchema = z.object({
  is_full_page: z.boolean(),
  title: z.array(richTextItemResponseSchema).max(100).optional(),
  status: apiTranscriptionStatusSchema.optional(),
  children: transcriptionChildrenResponseSchema.optional(),
  calendar_event: transcriptionCalendarEventResponseSchema.optional(),
  recording: transcriptionRecordingResponseSchema.optional(),
}).meta({ id: 'transcriptionBlockResponse' })
export type transcriptionBlockResponse = z.infer<typeof transcriptionBlockResponseSchema>

export const contentWithRichTextAndColorResponseSchema = z.object({
  rich_text: z.array(richTextItemResponseSchema).max(100),
  color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
}).meta({ id: 'contentWithRichTextAndColorResponse' })
export type contentWithRichTextAndColorResponse = z.infer<typeof contentWithRichTextAndColorResponseSchema>

export const toggleBlockObjectResponseSchema = z.object({
  type: z.literal("toggle"),
  toggle: contentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'toggleBlockObjectResponse' })
export type toggleBlockObjectResponse = z.infer<typeof toggleBlockObjectResponseSchema>

export const toDoBlockObjectResponseSchema = z.object({
  type: z.literal("to_do"),
  to_do: z.object({
    rich_text: z.array(richTextItemResponseSchema).max(100),
    color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    checked: z.boolean(),
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'toDoBlockObjectResponse' })
export type toDoBlockObjectResponse = z.infer<typeof toDoBlockObjectResponseSchema>

export const titleObjectResponseSchema = z.object({
  title: z.string(),
})
export type titleObjectResponse = z.infer<typeof titleObjectResponseSchema>

export const titleDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("title").describe("Always `title`"),
  title: emptyObjectSchema,
})
export type titleDatabasePropertyConfigResponse = z.infer<typeof titleDatabasePropertyConfigResponseSchema>

export const titleArrayBasedPropertyValueResponseSchema = z.object({
  type: z.literal("title").describe("Always `title`"),
  title: z.array(richTextItemResponseSchema).max(100),
}).meta({ id: 'titleArrayBasedPropertyValueResponse' })
export type titleArrayBasedPropertyValueResponse = z.infer<typeof titleArrayBasedPropertyValueResponseSchema>

export const timelinePreferenceRequestSchema = z.object({
  zoom_level: z.enum(["hours", "day", "week", "bi_week", "month", "quarter", "year", "5_years"]).describe("Zoom level for the timeline."),
  center_timestamp: z.number().int().optional().describe("Timestamp (ms) to center the timeline view on."),
})
export type timelinePreferenceRequest = z.infer<typeof timelinePreferenceRequestSchema>

export const timelineArrowsByRequestSchema = z.object({
  property_id: z.string().nullable().optional().describe("Relation property ID used for dependency arrows, or null to disable arrows."),
})
export type timelineArrowsByRequest = z.infer<typeof timelineArrowsByRequestSchema>

export const timelineViewConfigRequestSchema = z.object({
  type: z.literal("timeline").describe("The view type. Must be \"timeline\"."),
  date_property_id: z.string().describe("Property ID of the date property used for the start of timeline items."),
  end_date_property_id: z.string().nullable().optional().describe("Property ID of the date property used for the end of timeline items. Pass null to clear."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration on timeline items. Pass null to clear."),
  show_table: z.boolean().nullable().optional().describe("Whether to show the table panel alongside the timeline. Pass null to clear."),
  table_properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property configuration for the table panel (when show_table is true). Pass null to clear."),
  preference: timelinePreferenceRequestSchema.nullable().optional().describe("Timeline display preferences (zoom level and center position). Pass null to clear."),
  arrows_by: timelineArrowsByRequestSchema.nullable().optional().describe("Configuration for dependency arrows between timeline items. Pass null to clear."),
  color_by: z.boolean().nullable().optional().describe("Whether to color timeline items by a property. Pass null to clear."),
})
export type timelineViewConfigRequest = z.infer<typeof timelineViewConfigRequestSchema>

export const textRichTextItemRequestSchema = z.object({
  type: z.literal("text").optional().describe("Always `text`"),
  text: z.object({
    content: z.string().max(2000).describe("The actual text content of the text."),
    link: z.object({
      url: z.string().describe("The URL of the link."),
    }).nullable().optional().describe("An object with information about any inline link in this text, if included."),
  }).describe("If a rich text object's type value is `text`, then the corresponding text field contains an object including the text content and any inline link."),
})
export type textRichTextItemRequest = z.infer<typeof textRichTextItemRequestSchema>

export const textGroupByConfigRequestSchema = z.object({
  type: z.enum(["text", "title", "url", "email", "phone_number"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  group_by: z.enum(["exact", "alphabet_prefix"]).describe("How to group text values. \"exact\" = exact match, \"alphabet_prefix\" = first letter."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type textGroupByConfigRequest = z.infer<typeof textGroupByConfigRequestSchema>

export const templateMentionUserTemplateMentionRequestSchema = z.object({
  type: z.literal("template_mention_user").optional().describe("Always `template_mention_user`"),
  template_mention_user: z.literal("me").describe("The user of the template mention."),
})
export type templateMentionUserTemplateMentionRequest = z.infer<typeof templateMentionUserTemplateMentionRequestSchema>

export const templateMentionDateTemplateMentionRequestSchema = z.object({
  type: z.literal("template_mention_date").optional().describe("Always `template_mention_date`"),
  template_mention_date: z.enum(["today", "now"]).describe("The date of the template mention."),
})
export type templateMentionDateTemplateMentionRequest = z.infer<typeof templateMentionDateTemplateMentionRequestSchema>

export const templateBlockObjectResponseSchema = z.object({
  type: z.literal("template"),
  template: z.object({
    rich_text: z.array(richTextItemResponseSchema).max(100),
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'templateBlockObjectResponse' })
export type templateBlockObjectResponse = z.infer<typeof templateBlockObjectResponseSchema>

export const selectGroupByConfigRequestSchema = z.object({
  type: z.enum(["select", "multi_select"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type selectGroupByConfigRequest = z.infer<typeof selectGroupByConfigRequestSchema>

export const statusGroupByConfigRequestSchema = z.object({
  type: z.literal("status").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  group_by: z.enum(["group", "option"]).describe("How to group status values. \"group\" groups by status group (To Do/In Progress/Done), \"option\" groups by individual option."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type statusGroupByConfigRequest = z.infer<typeof statusGroupByConfigRequestSchema>

export const personGroupByConfigRequestSchema = z.object({
  type: z.enum(["person", "created_by", "last_edited_by"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type personGroupByConfigRequest = z.infer<typeof personGroupByConfigRequestSchema>

export const relationGroupByConfigRequestSchema = z.object({
  type: z.literal("relation").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type relationGroupByConfigRequest = z.infer<typeof relationGroupByConfigRequestSchema>

export const dateGroupByConfigRequestSchema = z.object({
  type: z.enum(["date", "created_time", "last_edited_time"]).describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  group_by: z.enum(["relative", "day", "week", "month", "year"]).describe("Granularity for date grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
  start_day_of_week: z.union([z.literal(0), z.literal(1)]).optional().describe("Start day of week for week grouping (0 = Sunday, 1 = Monday)."),
})
export type dateGroupByConfigRequest = z.infer<typeof dateGroupByConfigRequestSchema>

export const numberGroupByConfigRequestSchema = z.object({
  type: z.literal("number").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
  range_start: z.number().optional().describe("Start of the range for number grouping buckets."),
  range_end: z.number().optional().describe("End of the range for number grouping buckets."),
  range_size: z.number().gt(0).optional().describe("Size of each bucket in number grouping. Must be greater than 0."),
})
export type numberGroupByConfigRequest = z.infer<typeof numberGroupByConfigRequestSchema>

export const checkboxGroupByConfigRequestSchema = z.object({
  type: z.literal("checkbox").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID to group by."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type checkboxGroupByConfigRequest = z.infer<typeof checkboxGroupByConfigRequestSchema>

export const formulaDateSubGroupByRequestSchema = z.object({
  type: z.literal("date").describe("The formula result type for grouping."),
  group_by: z.enum(["relative", "day", "week", "month", "year"]).describe("Granularity for date grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  start_day_of_week: z.union([z.literal(0), z.literal(1)]).optional().describe("Start day of week for week grouping (0 = Sunday, 1 = Monday)."),
})
export type formulaDateSubGroupByRequest = z.infer<typeof formulaDateSubGroupByRequestSchema>

export const formulaTextSubGroupByRequestSchema = z.object({
  type: z.literal("text").describe("The formula result type for grouping."),
  group_by: z.enum(["exact", "alphabet_prefix"]).describe("How to group text values. \"exact\" = exact match, \"alphabet_prefix\" = first letter."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
})
export type formulaTextSubGroupByRequest = z.infer<typeof formulaTextSubGroupByRequestSchema>

export const formulaNumberSubGroupByRequestSchema = z.object({
  type: z.literal("number").describe("The formula result type for grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
  range_start: z.number().optional().describe("Start of the range for number grouping buckets."),
  range_end: z.number().optional().describe("End of the range for number grouping buckets."),
  range_size: z.number().gt(0).optional().describe("Size of each bucket in number grouping. Must be greater than 0."),
})
export type formulaNumberSubGroupByRequest = z.infer<typeof formulaNumberSubGroupByRequestSchema>

export const formulaCheckboxSubGroupByRequestSchema = z.object({
  type: z.literal("checkbox").describe("The formula result type for grouping."),
  sort: z.object({
    type: z.enum(["manual", "ascending", "descending"]).describe("Sort direction for groups."),
  }).describe("Sort order for groups."),
})
export type formulaCheckboxSubGroupByRequest = z.infer<typeof formulaCheckboxSubGroupByRequestSchema>

export const formulaGroupByConfigRequestSchema = z.object({
  type: z.literal("formula").describe("The property type for grouping."),
  property_id: z.string().describe("Property ID of the formula to group by."),
  group_by: z.union([formulaDateSubGroupByRequestSchema, formulaTextSubGroupByRequestSchema, formulaNumberSubGroupByRequestSchema, formulaCheckboxSubGroupByRequestSchema]).describe("Sub-group-by configuration based on the formula result type."),
  hide_empty_groups: z.boolean().optional().describe("Whether to hide groups that have no items."),
})
export type formulaGroupByConfigRequest = z.infer<typeof formulaGroupByConfigRequestSchema>

export const groupByConfigRequestSchema = z.union([selectGroupByConfigRequestSchema, statusGroupByConfigRequestSchema, personGroupByConfigRequestSchema, relationGroupByConfigRequestSchema, dateGroupByConfigRequestSchema, textGroupByConfigRequestSchema, numberGroupByConfigRequestSchema, checkboxGroupByConfigRequestSchema, formulaGroupByConfigRequestSchema]).describe("Group-by configuration based on property type.").meta({ id: 'groupByConfigRequest' })
export type groupByConfigRequest = z.infer<typeof groupByConfigRequestSchema>

export const subtaskConfigRequestSchema = z.object({
  property_id: z.string().optional().describe("Relation property ID used for parent-child nesting."),
  display_mode: z.enum(["show", "hidden", "flattened", "disabled"]).optional().describe("How sub-items are displayed. \"show\" renders hierarchically with toggles, \"hidden\" shows parents with a count, \"flattened\" shows sub-items with a parent indicator, \"disabled\" turns off sub-item rendering."),
  filter_scope: z.enum(["parents", "parents_and_subitems", "subitems"]).optional().describe("Which items are included when filtering. \"parents\" includes parent items only, \"parents_and_subitems\" includes both, \"subitems\" includes sub-items only."),
  toggle_column_id: z.string().optional().describe("Property ID of the column showing the sub-item expand/collapse toggle."),
})
export type subtaskConfigRequest = z.infer<typeof subtaskConfigRequestSchema>

export const tableViewConfigRequestSchema = z.object({
  type: z.literal("table").describe("The view type. Must be \"table\"."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration. Pass null to clear."),
  group_by: groupByConfigRequestSchema.nullable().optional().describe("Group-by configuration for the table. Pass null to remove grouping."),
  subtasks: subtaskConfigRequestSchema.nullable().optional().describe("Subtask (sub-item) configuration. Pass null to reset subtask config to defaults (which may show subtasks). Use `{ \"display_mode\": \"disabled\" }` to explicitly disable subtasks."),
  wrap_cells: z.boolean().optional().describe("Whether to wrap cell content in the table."),
  frozen_column_index: z.number().int().min(-1).optional().describe("Index of the last frozen column. Columns up to and including this index are frozen. Use -1 to unfreeze all columns."),
  show_vertical_lines: z.boolean().optional().describe("Whether to show vertical grid lines between columns."),
}).meta({ id: 'tableViewConfigRequest' })
export type tableViewConfigRequest = z.infer<typeof tableViewConfigRequestSchema>

export const richTextItemRequestCommonSchema = z.object({
  annotations: z.object({
    bold: z.boolean().optional().describe("Whether the text is formatted as bold."),
    italic: z.boolean().optional().describe("Whether the text is formatted as italic."),
    strikethrough: z.boolean().optional().describe("Whether the text is formatted with a strikethrough."),
    underline: z.boolean().optional().describe("Whether the text is formatted with an underline."),
    code: z.boolean().optional().describe("Whether the text is formatted as code."),
    color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).optional().describe("The color of the text."),
  }).optional().describe("All rich text objects contain an annotations object that sets the styling for the rich text."),
})
export type richTextItemRequestCommon = z.infer<typeof richTextItemRequestCommonSchema>

export const mentionRichTextItemRequestSchema = z.object({
  type: z.literal("mention").optional().describe("Always `mention`"),
  mention: z.union([z.object({
    type: z.literal("user").optional().describe("Always `user`"),
    user: z.object({
      id: z.string().describe("The ID of the user."),
      object: z.literal("user").optional().describe("The user object type name."),
    }).describe("Details of the user mention."),
  }), z.object({
    type: z.literal("date").optional().describe("Always `date`"),
    date: z.object({
      start: z.string().date().describe("The start date of the date object."),
      end: z.string().date().nullable().optional().describe("The end date of the date object, if any."),
      time_zone: timeZoneRequestSchema.nullable().optional().describe("The time zone of the date object, if any. E.g. America/Los_Angeles, Europe/London, etc."),
    }).describe("Details of the date mention."),
  }), z.object({
    type: z.literal("page").optional().describe("Always `page`"),
    page: z.object({
      id: z.string().describe("The ID of the page in the mention."),
    }).describe("Details of the page mention."),
  }), z.object({
    type: z.literal("database").optional().describe("Always `database`"),
    database: z.object({
      id: z.string().describe("The ID of the database in the mention."),
    }).describe("Details of the database mention."),
  }), z.object({
    type: z.literal("template_mention").optional().describe("Always `template_mention`"),
    template_mention: z.union([templateMentionDateTemplateMentionRequestSchema, templateMentionUserTemplateMentionRequestSchema]).describe("Details of the template mention."),
  }), z.object({
    type: z.literal("custom_emoji").optional().describe("Always `custom_emoji`"),
    custom_emoji: z.object({
      id: z.string().describe("The ID of the custom emoji."),
      name: z.string().optional().describe("The name of the custom emoji."),
      url: z.string().optional().describe("The URL of the custom emoji."),
    }).describe("Details of the custom emoji mention."),
  })]).describe("Mention objects represent an inline mention of a database, date, link preview mention, page, template mention, or user. A mention is created in the Notion UI when a user types `@` followed by the name of the reference."),
})
export type mentionRichTextItemRequest = z.infer<typeof mentionRichTextItemRequestSchema>

export const equationRichTextItemRequestSchema = z.object({
  type: z.literal("equation").optional().describe("Always `equation`"),
  equation: z.object({
    expression: z.string().describe("A KaTeX compatible string."),
  }).describe("Notion supports inline LaTeX equations as rich text objects with a type value of `equation`."),
})
export type equationRichTextItemRequest = z.infer<typeof equationRichTextItemRequestSchema>

export const richTextItemRequestSchema = z.union([richTextItemRequestCommonSchema.merge(textRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(mentionRichTextItemRequestSchema), richTextItemRequestCommonSchema.merge(equationRichTextItemRequestSchema)]).meta({ id: 'richTextItemRequest' })
export type richTextItemRequest = z.infer<typeof richTextItemRequestSchema>

export const contentWithTableRowRequestSchema = z.object({
  cells: z.array(z.array(richTextItemRequestSchema)).max(100),
}).meta({ id: 'contentWithTableRowRequest' })
export type contentWithTableRowRequest = z.infer<typeof contentWithTableRowRequestSchema>

export const tableRowRequestSchema = z.object({
  table_row: contentWithTableRowRequestSchema,
  type: z.literal("table_row").optional(),
  object: z.literal("block").optional(),
}).meta({ id: 'tableRowRequest' })
export type tableRowRequest = z.infer<typeof tableRowRequestSchema>

export const contentWithTableRowResponseSchema = z.object({
  cells: z.array(z.array(richTextItemResponseSchema)).max(100),
}).meta({ id: 'contentWithTableRowResponse' })
export type contentWithTableRowResponse = z.infer<typeof contentWithTableRowResponseSchema>

export const tableRowBlockObjectResponseSchema = z.object({
  type: z.literal("table_row"),
  table_row: contentWithTableRowResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'tableRowBlockObjectResponse' })
export type tableRowBlockObjectResponse = z.infer<typeof tableRowBlockObjectResponseSchema>

export const tableRequestWithTableRowChildrenSchema = z.object({
  table_width: z.number().int().min(1),
  children: z.array(tableRowRequestSchema).min(1).max(100),
  has_column_header: z.boolean().optional(),
  has_row_header: z.boolean().optional(),
}).meta({ id: 'tableRequestWithTableRowChildren' })
export type tableRequestWithTableRowChildren = z.infer<typeof tableRequestWithTableRowChildrenSchema>

export const tableOfContentsBlockObjectResponseSchema = z.object({
  type: z.literal("table_of_contents"),
  table_of_contents: z.object({
    color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type tableOfContentsBlockObjectResponse = z.infer<typeof tableOfContentsBlockObjectResponseSchema>

export const tableMergedCellResponseSchema = z.object({
  row_index: z.number().int().min(0),
  column_index: z.number().int().min(0),
  row_span: z.number().int().min(1),
  column_span: z.number().int().min(1),
})
export type tableMergedCellResponse = z.infer<typeof tableMergedCellResponseSchema>

export const contentWithTableResponseSchema = z.object({
  has_column_header: z.boolean(),
  has_row_header: z.boolean(),
  table_width: z.number().int().min(1),
  merged_cells: z.array(tableMergedCellResponseSchema),
})
export type contentWithTableResponse = z.infer<typeof contentWithTableResponseSchema>

export const tableBlockObjectResponseSchema = z.object({
  type: z.literal("table"),
  table: contentWithTableResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'tableBlockObjectResponse' })
export type tableBlockObjectResponse = z.infer<typeof tableBlockObjectResponseSchema>

export const fileUploadPageIconRequestSchema = z.object({
  type: z.literal("file_upload").optional().describe("Always `file_upload`"),
  file_upload: z.object({
    id: z.string().describe("ID of a FileUpload object that has the status `uploaded`."),
  }),
})
export type fileUploadPageIconRequest = z.infer<typeof fileUploadPageIconRequestSchema>

export const emojiPageIconRequestSchema = z.object({
  type: z.literal("emoji").optional().describe("Always `emoji`"),
  emoji: z.string().describe("An emoji character."),
})
export type emojiPageIconRequest = z.infer<typeof emojiPageIconRequestSchema>

export const externalPageIconRequestSchema = z.object({
  type: z.literal("external").optional().describe("Always `external`"),
  external: z.object({
    url: z.string().describe("The URL of the external file."),
  }),
})
export type externalPageIconRequest = z.infer<typeof externalPageIconRequestSchema>

export const customEmojiPageIconRequestSchema = z.object({
  type: z.literal("custom_emoji").optional().describe("Always `custom_emoji`"),
  custom_emoji: z.object({
    id: z.string().describe("The ID of the custom emoji."),
    name: z.string().optional().describe("The name of the custom emoji."),
    url: z.string().optional().describe("The URL of the custom emoji."),
  }),
})
export type customEmojiPageIconRequest = z.infer<typeof customEmojiPageIconRequestSchema>

export const iconPageIconRequestSchema = z.object({
  type: z.literal("icon").optional().describe("Always `icon`"),
  icon: z.object({
    name: z.string().describe("The name of the Notion icon (e.g. pizza, meeting, home). See the Notion icon picker for valid names."),
    color: z.enum(["gray", "lightgray", "brown", "yellow", "orange", "green", "blue", "purple", "pink", "red"]).optional().describe("The color variant of the icon. Defaults to gray if not specified. Valid values: gray, lightgray, brown, yellow, orange, green, blue, purple, pink, red."),
  }).describe("A Notion native icon, specified by name and optional color."),
})
export type iconPageIconRequest = z.infer<typeof iconPageIconRequestSchema>

export const pageIconRequestSchema = z.union([fileUploadPageIconRequestSchema, emojiPageIconRequestSchema, externalPageIconRequestSchema, customEmojiPageIconRequestSchema, iconPageIconRequestSchema])
export type pageIconRequest = z.infer<typeof pageIconRequestSchema>

export const contentWithRichTextColorAndIconRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  icon: pageIconRequestSchema.optional(),
}).meta({ id: 'contentWithRichTextColorAndIconRequest' })
export type contentWithRichTextColorAndIconRequest = z.infer<typeof contentWithRichTextColorAndIconRequestSchema>

export const tabItemRequestWithoutChildrenSchema = z.object({
  paragraph: contentWithRichTextColorAndIconRequestSchema,
  type: z.literal("paragraph").optional(),
  object: z.literal("block").optional(),
}).meta({ id: 'tabItemRequestWithoutChildren' })
export type tabItemRequestWithoutChildren = z.infer<typeof tabItemRequestWithoutChildrenSchema>

export const tabRequestWithTabItemChildrenSchema = z.object({
  children: z.array(tabItemRequestWithoutChildrenSchema).min(1).max(100),
}).meta({ id: 'tabRequestWithTabItemChildren' })
export type tabRequestWithTabItemChildren = z.infer<typeof tabRequestWithTabItemChildrenSchema>

export const mediaContentWithUrlAndCaptionRequestSchema = z.object({
  url: z.string(),
  caption: z.array(richTextItemRequestSchema).max(100).optional(),
}).meta({ id: 'mediaContentWithUrlAndCaptionRequest' })
export type mediaContentWithUrlAndCaptionRequest = z.infer<typeof mediaContentWithUrlAndCaptionRequestSchema>

export const fileUploadIdRequestSchema = z.object({
  id: idRequestSchema,
})
export type fileUploadIdRequest = z.infer<typeof fileUploadIdRequestSchema>

export const embedFileUploadRequestSchema = z.object({
  file_upload: fileUploadIdRequestSchema,
  type: z.literal("file_upload").optional(),
  caption: z.array(richTextItemRequestSchema).max(100).optional(),
}).meta({ id: 'embedFileUploadRequest' })
export type embedFileUploadRequest = z.infer<typeof embedFileUploadRequestSchema>

export const externalFileRequestSchema = z.object({
  url: textRequestSchema,
})
export type externalFileRequest = z.infer<typeof externalFileRequestSchema>

export const mediaContentWithFileAndCaptionRequestSchema = z.union([z.object({
  external: externalFileRequestSchema,
  type: z.literal("external").optional(),
  caption: z.array(richTextItemRequestSchema).max(100).optional(),
}), z.object({
  file_upload: fileUploadIdRequestSchema,
  type: z.literal("file_upload").optional(),
  caption: z.array(richTextItemRequestSchema).max(100).optional(),
})]).meta({ id: 'mediaContentWithFileAndCaptionRequest' })
export type mediaContentWithFileAndCaptionRequest = z.infer<typeof mediaContentWithFileAndCaptionRequestSchema>

export const mediaContentWithFileNameAndCaptionRequestSchema = z.union([z.object({
  external: externalFileRequestSchema,
  type: z.literal("external").optional(),
  caption: z.array(richTextItemRequestSchema).max(100).optional(),
  name: stringRequestSchema.optional(),
}), z.object({
  file_upload: fileUploadIdRequestSchema,
  type: z.literal("file_upload").optional(),
  caption: z.array(richTextItemRequestSchema).max(100).optional(),
  name: stringRequestSchema.optional(),
})]).meta({ id: 'mediaContentWithFileNameAndCaptionRequest' })
export type mediaContentWithFileNameAndCaptionRequest = z.infer<typeof mediaContentWithFileNameAndCaptionRequestSchema>

export const languageRequestSchema = z.enum(["abap", "abc", "agda", "arduino", "ascii art", "assembly", "bash", "basic", "bnf", "c", "c#", "c++", "clojure", "coffeescript", "coq", "css", "dart", "dhall", "diff", "docker", "ebnf", "elixir", "elm", "erlang", "f#", "flow", "fortran", "gherkin", "glsl", "go", "graphql", "groovy", "haskell", "hcl", "html", "idris", "java", "javascript", "json", "julia", "kotlin", "latex", "less", "lisp", "livescript", "llvm ir", "lua", "makefile", "markdown", "markup", "matlab", "mathematica", "mermaid", "nix", "notion formula", "objective-c", "ocaml", "pascal", "perl", "php", "plain text", "powershell", "prolog", "protobuf", "purescript", "python", "r", "racket", "reason", "ruby", "rust", "sass", "scala", "scheme", "scss", "shell", "smalltalk", "solidity", "sql", "swift", "toml", "typescript", "vb.net", "verilog", "vhdl", "visual basic", "webassembly", "xml", "yaml", "java/c/c++/c#"])
export type languageRequest = z.infer<typeof languageRequestSchema>

export const contentWithExpressionRequestSchema = z.object({
  expression: z.string(),
})
export type contentWithExpressionRequest = z.infer<typeof contentWithExpressionRequestSchema>

export const customBlockDataSourceRequestSchema = z.object({
  key: z.string().describe("Stable key declared by the custom block's manifest. Identifies which slot in the block this binding fills."),
  data_source_id: idRequestSchema,
  property_ids_by_key: z.record(z.string(), z.string()).optional(),
})
export type customBlockDataSourceRequest = z.infer<typeof customBlockDataSourceRequestSchema>

export const customBlockConfigurationRequestSchema = z.object({
  data_sources: z.array(customBlockDataSourceRequestSchema).max(100).optional(),
  definition_id: idRequestSchema.optional(),
})
export type customBlockConfigurationRequest = z.infer<typeof customBlockConfigurationRequestSchema>

export const headerContentWithRichTextAndColorRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  is_toggleable: z.boolean().optional(),
}).meta({ id: 'headerContentWithRichTextAndColorRequest' })
export type headerContentWithRichTextAndColorRequest = z.infer<typeof headerContentWithRichTextAndColorRequestSchema>

export const contentWithRichTextAndColorRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
}).meta({ id: 'contentWithRichTextAndColorRequest' })
export type contentWithRichTextAndColorRequest = z.infer<typeof contentWithRichTextAndColorRequestSchema>

export const contentWithRichTextRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
}).meta({ id: 'contentWithRichTextRequest' })
export type contentWithRichTextRequest = z.infer<typeof contentWithRichTextRequestSchema>

const _blockObjectRequestWithoutChildrenSchema = z.union([z.object({
  embed: z.union([mediaContentWithUrlAndCaptionRequestSchema, embedFileUploadRequestSchema]),
  type: z.literal("embed").optional(),
  object: z.literal("block").optional(),
}), z.object({
  bookmark: mediaContentWithUrlAndCaptionRequestSchema,
  type: z.literal("bookmark").optional(),
  object: z.literal("block").optional(),
}), z.object({
  image: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("image").optional(),
  object: z.literal("block").optional(),
}), z.object({
  video: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("video").optional(),
  object: z.literal("block").optional(),
}), z.object({
  pdf: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("pdf").optional(),
  object: z.literal("block").optional(),
}), z.object({
  file: mediaContentWithFileNameAndCaptionRequestSchema,
  type: z.literal("file").optional(),
  object: z.literal("block").optional(),
}), z.object({
  audio: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("audio").optional(),
  object: z.literal("block").optional(),
}), z.object({
  code: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    language: languageRequestSchema,
    caption: z.array(richTextItemRequestSchema).max(100).optional(),
  }),
  type: z.literal("code").optional(),
  object: z.literal("block").optional(),
}), z.object({
  equation: contentWithExpressionRequestSchema,
  type: z.literal("equation").optional(),
  object: z.literal("block").optional(),
}), z.object({
  divider: emptyObjectSchema,
  type: z.literal("divider").optional(),
  object: z.literal("block").optional(),
}), z.object({
  breadcrumb: emptyObjectSchema,
  type: z.literal("breadcrumb").optional(),
  object: z.literal("block").optional(),
}), z.object({
  tab: emptyObjectSchema,
  type: z.literal("tab").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table_of_contents: z.object({
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }),
  type: z.literal("table_of_contents").optional(),
  object: z.literal("block").optional(),
}), z.object({
  link_to_page: z.union([z.object({
    page_id: idRequestSchema,
    type: z.literal("page_id").optional(),
  }), z.object({
    database_id: idRequestSchema,
    type: z.literal("database_id").optional(),
  }), z.object({
    comment_id: idRequestSchema,
    type: z.literal("comment_id").optional(),
  })]),
  type: z.literal("link_to_page").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table_row: contentWithTableRowRequestSchema,
  type: z.literal("table_row").optional(),
  object: z.literal("block").optional(),
}), z.object({
  custom_block: customBlockConfigurationRequestSchema,
  type: z.literal("custom_block").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_1: headerContentWithRichTextAndColorRequestSchema,
  type: z.literal("heading_1").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_2: headerContentWithRichTextAndColorRequestSchema,
  type: z.literal("heading_2").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_3: headerContentWithRichTextAndColorRequestSchema,
  type: z.literal("heading_3").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_4: headerContentWithRichTextAndColorRequestSchema,
  type: z.literal("heading_4").optional(),
  object: z.literal("block").optional(),
}), z.object({
  paragraph: contentWithRichTextColorAndIconRequestSchema,
  type: z.literal("paragraph").optional(),
  object: z.literal("block").optional(),
}), z.object({
  bulleted_list_item: contentWithRichTextAndColorRequestSchema,
  type: z.literal("bulleted_list_item").optional(),
  object: z.literal("block").optional(),
}), z.object({
  numbered_list_item: contentWithRichTextAndColorRequestSchema,
  type: z.literal("numbered_list_item").optional(),
  object: z.literal("block").optional(),
}), z.object({
  quote: contentWithRichTextAndColorRequestSchema,
  type: z.literal("quote").optional(),
  object: z.literal("block").optional(),
}), z.object({
  to_do: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    checked: z.boolean().optional(),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }),
  type: z.literal("to_do").optional(),
  object: z.literal("block").optional(),
}), z.object({
  toggle: contentWithRichTextAndColorRequestSchema,
  type: z.literal("toggle").optional(),
  object: z.literal("block").optional(),
}), z.object({
  template: contentWithRichTextRequestSchema,
  type: z.literal("template").optional(),
  object: z.literal("block").optional(),
}), z.object({
  callout: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    icon: pageIconRequestSchema.optional(),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }),
  type: z.literal("callout").optional(),
  object: z.literal("block").optional(),
}), z.object({
  synced_block: z.object({
    synced_from: z.object({
      block_id: idRequestSchema,
      type: z.literal("block_id").optional(),
    }).nullable(),
  }),
  type: z.literal("synced_block").optional(),
  object: z.literal("block").optional(),
})]).meta({ id: 'blockObjectRequestWithoutChildren' })

export const blockObjectRequestWithoutChildrenSchema: z.ZodType<any> = _blockObjectRequestWithoutChildrenSchema
export type blockObjectRequestWithoutChildren = z.infer<typeof blockObjectRequestWithoutChildrenSchema>

export const paragraphWithSingleLevelOfChildrenRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  icon: pageIconRequestSchema.optional(),
  children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
}).meta({ id: 'paragraphWithSingleLevelOfChildrenRequest' })
export type paragraphWithSingleLevelOfChildrenRequest = z.infer<typeof paragraphWithSingleLevelOfChildrenRequestSchema>

export const tabItemRequestWithSingleLevelOfChildrenSchema = z.object({
  paragraph: paragraphWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("paragraph").optional(),
  object: z.literal("block").optional(),
}).meta({ id: 'tabItemRequestWithSingleLevelOfChildren' })
export type tabItemRequestWithSingleLevelOfChildren = z.infer<typeof tabItemRequestWithSingleLevelOfChildrenSchema>

export const tabRequestWithNestedTabItemChildrenSchema = z.object({
  children: z.array(tabItemRequestWithSingleLevelOfChildrenSchema).min(1).max(100),
}).meta({ id: 'tabRequestWithNestedTabItemChildren' })
export type tabRequestWithNestedTabItemChildren = z.infer<typeof tabRequestWithNestedTabItemChildrenSchema>

export const tabBlockObjectResponseSchema = z.object({
  type: z.literal("tab"),
  tab: emptyObjectSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type tabBlockObjectResponse = z.infer<typeof tabBlockObjectResponseSchema>

export const syncedBlockBlockObjectResponseSchema = z.object({
  type: z.literal("synced_block"),
  synced_block: z.object({
    synced_from: z.object({
      type: z.literal("block_id"),
      block_id: idRequestSchema,
    }).nullable(),
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type syncedBlockBlockObjectResponse = z.infer<typeof syncedBlockBlockObjectResponseSchema>

export const stringFormulaPropertyValueResponseSchema = z.object({
  type: z.literal("string").describe("Always `string`"),
  string: z.string().nullable(),
})
export type stringFormulaPropertyValueResponse = z.infer<typeof stringFormulaPropertyValueResponseSchema>

export const partialSelectPropertyValueResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
})
export type partialSelectPropertyValueResponse = z.infer<typeof partialSelectPropertyValueResponseSchema>

export const statusSimplePropertyValueResponseSchema = z.object({
  type: z.literal("status").describe("Always `status`"),
  status: partialSelectPropertyValueResponseSchema.nullable(),
})
export type statusSimplePropertyValueResponse = z.infer<typeof statusSimplePropertyValueResponseSchema>

export const statusPropertyResponseSchema = z.object({
  id: z.string().describe("The ID of the status option."),
  name: z.string().describe("The name of the status option."),
  color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("The color of the status option."),
  description: z.string().nullable().describe("The description of the status option."),
})
export type statusPropertyResponse = z.infer<typeof statusPropertyResponseSchema>

export const selectColorSchema = z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`")
export type selectColor = z.infer<typeof selectColorSchema>

export const statusDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("status").describe("Always `status`"),
  status: z.object({
    default_option: z.string().nullable().describe("The name of the configured default status option, or null when no default is configured. Read-only."),
    options: z.array(statusPropertyResponseSchema).describe("The options for the status property."),
    groups: z.array(z.object({
      id: z.string().describe("The ID of the status group."),
      name: z.string().describe("The name of the status group."),
      color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]).describe("The color of the status group."),
      option_ids: z.array(z.string()).describe("The IDs of the status options in this group."),
    })).max(100).describe("The groups for the status property."),
  }),
})
export type statusDatabasePropertyConfigResponse = z.infer<typeof statusDatabasePropertyConfigResponseSchema>

export const singlePropertyDatabasePropertyRelationConfigResponseSchema = z.object({
  type: z.literal("single_property").describe("Always `single_property`"),
  single_property: emptyObjectSchema,
})
export type singlePropertyDatabasePropertyRelationConfigResponse = z.infer<typeof singlePropertyDatabasePropertyRelationConfigResponseSchema>

export const numberSimplePropertyValueResponseSchema = z.object({
  type: z.literal("number").describe("Always `number`"),
  number: z.number().nullable(),
})
export type numberSimplePropertyValueResponse = z.infer<typeof numberSimplePropertyValueResponseSchema>

export const selectSimplePropertyValueResponseSchema = z.object({
  type: z.literal("select").describe("Always `select`"),
  select: partialSelectPropertyValueResponseSchema.nullable(),
})
export type selectSimplePropertyValueResponse = z.infer<typeof selectSimplePropertyValueResponseSchema>

export const multiSelectSimplePropertyValueResponseSchema = z.object({
  type: z.literal("multi_select").describe("Always `multi_select`"),
  multi_select: z.array(partialSelectPropertyValueResponseSchema).max(100),
})
export type multiSelectSimplePropertyValueResponse = z.infer<typeof multiSelectSimplePropertyValueResponseSchema>

export const dateSimplePropertyValueResponseSchema = z.object({
  type: z.literal("date").describe("Always `date`"),
  date: dateResponseSchema.nullable(),
})
export type dateSimplePropertyValueResponse = z.infer<typeof dateSimplePropertyValueResponseSchema>

export const emailSimplePropertyValueResponseSchema = z.object({
  type: z.literal("email").describe("Always `email`"),
  email: z.string().nullable(),
})
export type emailSimplePropertyValueResponse = z.infer<typeof emailSimplePropertyValueResponseSchema>

export const phoneNumberSimplePropertyValueResponseSchema = z.object({
  type: z.literal("phone_number").describe("Always `phone_number`"),
  phone_number: z.string().nullable(),
})
export type phoneNumberSimplePropertyValueResponse = z.infer<typeof phoneNumberSimplePropertyValueResponseSchema>

export const checkboxSimplePropertyValueResponseSchema = z.object({
  type: z.literal("checkbox").describe("Always `checkbox`"),
  checkbox: z.boolean(),
})
export type checkboxSimplePropertyValueResponse = z.infer<typeof checkboxSimplePropertyValueResponseSchema>

export const internalOrExternalFileWithNameResponseCommonSchema = z.object({
  name: z.string().describe("The name of the file."),
})
export type internalOrExternalFileWithNameResponseCommon = z.infer<typeof internalOrExternalFileWithNameResponseCommonSchema>

export const fileInternalOrExternalFileWithNameResponseSchema = z.object({
  type: z.literal("file").describe("Type of attachment. In this case, a file uploaded to a Notion workspace."),
  file: z.object({
    url: z.string().describe("The URL of the file."),
    expiry_time: z.string().datetime().describe("The time when the URL will expire."),
  }).describe("The file URL."),
})
export type fileInternalOrExternalFileWithNameResponse = z.infer<typeof fileInternalOrExternalFileWithNameResponseSchema>

export const externalInternalOrExternalFileWithNameResponseSchema = z.object({
  type: z.literal("external").describe("Type of attachment. In this case, an external URL."),
  external: z.object({
    url: z.string().describe("The URL of the external file or resource."),
  }).describe("The external URL."),
})
export type externalInternalOrExternalFileWithNameResponse = z.infer<typeof externalInternalOrExternalFileWithNameResponseSchema>

export const internalOrExternalFileWithNameResponseSchema = z.union([internalOrExternalFileWithNameResponseCommonSchema.merge(fileInternalOrExternalFileWithNameResponseSchema), internalOrExternalFileWithNameResponseCommonSchema.merge(externalInternalOrExternalFileWithNameResponseSchema)])
export type internalOrExternalFileWithNameResponse = z.infer<typeof internalOrExternalFileWithNameResponseSchema>

export const filesSimplePropertyValueResponseSchema = z.object({
  type: z.literal("files").describe("Always `files`"),
  files: z.array(internalOrExternalFileWithNameResponseSchema).max(100),
})
export type filesSimplePropertyValueResponse = z.infer<typeof filesSimplePropertyValueResponseSchema>

export const createdBySimplePropertyValueResponseSchema = z.object({
  type: z.literal("created_by").describe("Always `created_by`"),
  created_by: userValueResponseSchema,
}).meta({ id: 'createdBySimplePropertyValueResponse' })
export type createdBySimplePropertyValueResponse = z.infer<typeof createdBySimplePropertyValueResponseSchema>

export const createdTimeSimplePropertyValueResponseSchema = z.object({
  type: z.literal("created_time").describe("Always `created_time`"),
  created_time: z.string().datetime(),
})
export type createdTimeSimplePropertyValueResponse = z.infer<typeof createdTimeSimplePropertyValueResponseSchema>

export const lastEditedBySimplePropertyValueResponseSchema = z.object({
  type: z.literal("last_edited_by").describe("Always `last_edited_by`"),
  last_edited_by: userValueResponseSchema,
}).meta({ id: 'lastEditedBySimplePropertyValueResponse' })
export type lastEditedBySimplePropertyValueResponse = z.infer<typeof lastEditedBySimplePropertyValueResponseSchema>

export const lastEditedTimeSimplePropertyValueResponseSchema = z.object({
  type: z.literal("last_edited_time").describe("Always `last_edited_time`"),
  last_edited_time: z.string().datetime(),
})
export type lastEditedTimeSimplePropertyValueResponse = z.infer<typeof lastEditedTimeSimplePropertyValueResponseSchema>

export const booleanFormulaPropertyValueResponseSchema = z.object({
  type: z.literal("boolean").describe("Always `boolean`"),
  boolean: z.boolean().nullable(),
})
export type booleanFormulaPropertyValueResponse = z.infer<typeof booleanFormulaPropertyValueResponseSchema>

export const dateFormulaPropertyValueResponseSchema = z.object({
  type: z.literal("date").describe("Always `date`"),
  date: dateResponseSchema.nullable(),
})
export type dateFormulaPropertyValueResponse = z.infer<typeof dateFormulaPropertyValueResponseSchema>

export const numberFormulaPropertyValueResponseSchema = z.object({
  type: z.literal("number").describe("Always `number`"),
  number: z.number().nullable(),
})
export type numberFormulaPropertyValueResponse = z.infer<typeof numberFormulaPropertyValueResponseSchema>

export const formulaPropertyValueResponseSchema = z.union([booleanFormulaPropertyValueResponseSchema, dateFormulaPropertyValueResponseSchema, numberFormulaPropertyValueResponseSchema, stringFormulaPropertyValueResponseSchema, unsupportedFormulaPropertyValueResponseSchema])
export type formulaPropertyValueResponse = z.infer<typeof formulaPropertyValueResponseSchema>

export const formulaSimplePropertyValueResponseSchema = z.object({
  type: z.literal("formula").describe("Always `formula`"),
  formula: formulaPropertyValueResponseSchema,
})
export type formulaSimplePropertyValueResponse = z.infer<typeof formulaSimplePropertyValueResponseSchema>

export const buttonSimplePropertyValueResponseSchema = z.object({
  type: z.literal("button").describe("Always `button`"),
  button: emptyObjectSchema,
})
export type buttonSimplePropertyValueResponse = z.infer<typeof buttonSimplePropertyValueResponseSchema>

export const placePropertyValueResponseSchema = z.object({
  lat: z.number(),
  lon: z.number(),
  name: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  aws_place_id: z.string().nullable().optional(),
  google_place_id: z.string().nullable().optional(),
})
export type placePropertyValueResponse = z.infer<typeof placePropertyValueResponseSchema>

export const placeSimplePropertyValueResponseSchema = z.object({
  type: z.literal("place").describe("Always `place`"),
  place: placePropertyValueResponseSchema.nullable(),
})
export type placeSimplePropertyValueResponse = z.infer<typeof placeSimplePropertyValueResponseSchema>

export const simplePropertyValueResponseSchema = z.union([numberSimplePropertyValueResponseSchema, urlSimplePropertyValueResponseSchema, selectSimplePropertyValueResponseSchema, multiSelectSimplePropertyValueResponseSchema, statusSimplePropertyValueResponseSchema, dateSimplePropertyValueResponseSchema, emailSimplePropertyValueResponseSchema, phoneNumberSimplePropertyValueResponseSchema, checkboxSimplePropertyValueResponseSchema, filesSimplePropertyValueResponseSchema, createdBySimplePropertyValueResponseSchema, createdTimeSimplePropertyValueResponseSchema, lastEditedBySimplePropertyValueResponseSchema, lastEditedTimeSimplePropertyValueResponseSchema, formulaSimplePropertyValueResponseSchema, buttonSimplePropertyValueResponseSchema, uniqueIdSimplePropertyValueResponseSchema, verificationSimplePropertyValueResponseSchema, placeSimplePropertyValueResponseSchema]).meta({ id: 'simplePropertyValueResponse' })
export type simplePropertyValueResponse = z.infer<typeof simplePropertyValueResponseSchema>

export const richTextArrayBasedPropertyValueResponseSchema = z.object({
  type: z.literal("rich_text").describe("Always `rich_text`"),
  rich_text: z.array(richTextItemResponseSchema).max(100),
}).meta({ id: 'richTextArrayBasedPropertyValueResponse' })
export type richTextArrayBasedPropertyValueResponse = z.infer<typeof richTextArrayBasedPropertyValueResponseSchema>

export const groupObjectResponseSchema = z.object({
  id: z.string().uuid().describe("The ID of the group."),
  object: z.literal("group").describe("The group object type name."),
  name: z.string().nullable().describe("The name of the group."),
})
export type groupObjectResponse = z.infer<typeof groupObjectResponseSchema>

export const peopleArrayBasedPropertyValueResponseSchema = z.object({
  type: z.literal("people").describe("Always `people`"),
  people: z.array(z.union([userValueResponseSchema, groupObjectResponseSchema])),
}).meta({ id: 'peopleArrayBasedPropertyValueResponse' })
export type peopleArrayBasedPropertyValueResponse = z.infer<typeof peopleArrayBasedPropertyValueResponseSchema>

export const relationItemPropertyValueResponseSchema = z.object({
  id: idRequestSchema,
})
export type relationItemPropertyValueResponse = z.infer<typeof relationItemPropertyValueResponseSchema>

export const relationArrayBasedPropertyValueResponseSchema = z.object({
  type: z.literal("relation").describe("Always `relation`"),
  relation: z.array(relationItemPropertyValueResponseSchema).max(100),
  has_more: z.boolean().optional().describe("Whether the relation has more than 25 page references. Present on page property values; omitted in rollup array elements."),
})
export type relationArrayBasedPropertyValueResponse = z.infer<typeof relationArrayBasedPropertyValueResponseSchema>

export const arrayBasedPropertyValueResponseSchema = z.union([titleArrayBasedPropertyValueResponseSchema, richTextArrayBasedPropertyValueResponseSchema, peopleArrayBasedPropertyValueResponseSchema, relationArrayBasedPropertyValueResponseSchema]).meta({ id: 'arrayBasedPropertyValueResponse' })
export type arrayBasedPropertyValueResponse = z.infer<typeof arrayBasedPropertyValueResponseSchema>

export const simpleOrArrayPropertyValueResponseSchema = z.union([simplePropertyValueResponseSchema, arrayBasedPropertyValueResponseSchema]).meta({ id: 'simpleOrArrayPropertyValueResponse' })
export type simpleOrArrayPropertyValueResponse = z.infer<typeof simpleOrArrayPropertyValueResponseSchema>

export const selectPropertyResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: selectColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
  description: z.string().nullable(),
})
export type selectPropertyResponse = z.infer<typeof selectPropertyResponseSchema>

export const selectDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("select").describe("Always `select`"),
  select: z.object({
    options: z.array(selectPropertyResponseSchema),
  }),
})
export type selectDatabasePropertyConfigResponse = z.infer<typeof selectDatabasePropertyConfigResponseSchema>

export const rollupDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("rollup").describe("Always `rollup`"),
  rollup: z.object({
    function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]).describe("The function to use for the rollup, e.g. count, count_values, percent_not_empty, max."),
    rollup_property_name: z.string(),
    relation_property_name: z.string(),
    rollup_property_id: z.string(),
    relation_property_id: z.string(),
  }),
})
export type rollupDatabasePropertyConfigResponse = z.infer<typeof rollupDatabasePropertyConfigResponseSchema>

export const richTextDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("rich_text").describe("Always `rich_text`"),
  rich_text: emptyObjectSchema,
})
export type richTextDatabasePropertyConfigResponse = z.infer<typeof richTextDatabasePropertyConfigResponseSchema>

export const databasePropertyRelationConfigResponseCommonSchema = z.object({
  database_id: idResponseSchema,
  data_source_id: idResponseSchema,
  limit: z.number().int().nullable().describe("The maximum number of pages each page can relate to, or null when there is no limit. Read-only."),
})
export type databasePropertyRelationConfigResponseCommon = z.infer<typeof databasePropertyRelationConfigResponseCommonSchema>

export const dualPropertyDatabasePropertyRelationConfigResponseSchema = z.object({
  type: z.literal("dual_property").optional().describe("Always `dual_property`"),
  dual_property: z.object({
    synced_property_id: z.string(),
    synced_property_name: z.string(),
  }),
})
export type dualPropertyDatabasePropertyRelationConfigResponse = z.infer<typeof dualPropertyDatabasePropertyRelationConfigResponseSchema>

export const databasePropertyRelationConfigResponseSchema = z.union([databasePropertyRelationConfigResponseCommonSchema.merge(singlePropertyDatabasePropertyRelationConfigResponseSchema), databasePropertyRelationConfigResponseCommonSchema.merge(dualPropertyDatabasePropertyRelationConfigResponseSchema)])
export type databasePropertyRelationConfigResponse = z.infer<typeof databasePropertyRelationConfigResponseSchema>

export const relationDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("relation").describe("Always `relation`"),
  relation: databasePropertyRelationConfigResponseSchema,
})
export type relationDatabasePropertyConfigResponse = z.infer<typeof relationDatabasePropertyConfigResponseSchema>

export const quoteBlockObjectResponseSchema = z.object({
  type: z.literal("quote"),
  quote: contentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'quoteBlockObjectResponse' })
export type quoteBlockObjectResponse = z.infer<typeof quoteBlockObjectResponseSchema>

export const quickFilterConditionResponseSchema = z.record(z.string(), z.json()).describe("A property filter condition. Same shape as a property filter but without the \"property\" field. For example: { \"select\": { \"equals\": \"High\" } }. An empty object means the quick filter has no criteria yet.")
export type quickFilterConditionResponse = z.infer<typeof quickFilterConditionResponseSchema>

const _quickFilterConditionRequestSchema = z.union([emptyObjectSchema, z.union([z.object({
  title: textPropertyFilterSchema,
  type: z.literal("title").optional(),
}), z.object({
  rich_text: textPropertyFilterSchema,
  type: z.literal("rich_text").optional(),
}), z.object({
  number: numberPropertyFilterSchema,
  type: z.literal("number").optional(),
}), z.object({
  checkbox: checkboxPropertyFilterSchema,
  type: z.literal("checkbox").optional(),
}), z.object({
  select: selectPropertyFilterSchema,
  type: z.literal("select").optional(),
}), z.object({
  multi_select: multiSelectPropertyFilterSchema,
  type: z.literal("multi_select").optional(),
}), z.object({
  status: statusPropertyFilterSchema,
  type: z.literal("status").optional(),
}), z.object({
  date: datePropertyFilterSchema,
  type: z.literal("date").optional(),
}), z.object({
  people: peoplePropertyFilterSchema,
  type: z.literal("people").optional(),
}), z.object({
  files: existencePropertyFilterSchema,
  type: z.literal("files").optional(),
}), z.object({
  url: textPropertyFilterSchema,
  type: z.literal("url").optional(),
}), z.object({
  email: textPropertyFilterSchema,
  type: z.literal("email").optional(),
}), z.object({
  phone_number: textPropertyFilterSchema,
  type: z.literal("phone_number").optional(),
}), z.object({
  relation: relationPropertyFilterSchema,
  type: z.literal("relation").optional(),
}), z.object({
  created_by: peoplePropertyFilterSchema,
  type: z.literal("created_by").optional(),
}), z.object({
  created_time: datePropertyFilterSchema,
  type: z.literal("created_time").optional(),
}), z.object({
  last_edited_by: peoplePropertyFilterSchema,
  type: z.literal("last_edited_by").optional(),
}), z.object({
  last_edited_time: datePropertyFilterSchema,
  type: z.literal("last_edited_time").optional(),
}), z.object({
  formula: formulaPropertyFilterSchema,
  type: z.literal("formula").optional(),
}), z.object({
  unique_id: numberPropertyFilterSchema,
  type: z.literal("unique_id").optional(),
}), z.object({
  rollup: rollupPropertyFilterSchema,
  type: z.literal("rollup").optional(),
}), z.object({
  verification: z.union([verificationPropertyStatusFilterSchema, verificationPropertyDoesNotEqualFilterSchema]),
  type: z.literal("verification").optional(),
})])]).describe("A property filter condition. The quick filter key identifies the property. Pass an empty object to add the property to the filter bar without criteria.").meta({ id: 'quickFilterConditionRequest' })

export const quickFilterConditionRequestSchema: z.ZodType<any> = _quickFilterConditionRequestSchema
export type quickFilterConditionRequest = z.infer<typeof quickFilterConditionRequestSchema>

export const propertyDescriptionRequestSchema = z.string().min(1).max(280)
export type propertyDescriptionRequest = z.infer<typeof propertyDescriptionRequestSchema>

export const phoneNumberDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("phone_number").describe("Always `phone_number`"),
  phone_number: emptyObjectSchema,
})
export type phoneNumberDatabasePropertyConfigResponse = z.infer<typeof phoneNumberDatabasePropertyConfigResponseSchema>

export const peopleDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("people").describe("Always `people`"),
  people: emptyObjectSchema,
})
export type peopleDatabasePropertyConfigResponse = z.infer<typeof peopleDatabasePropertyConfigResponseSchema>

export const pdfBlockObjectResponseSchema = z.object({
  type: z.literal("pdf"),
  pdf: mediaContentWithFileAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'pdfBlockObjectResponse' })
export type pdfBlockObjectResponse = z.infer<typeof pdfBlockObjectResponseSchema>

export const partialUserObjectRequestSchema = z.object({
  id: z.string().describe("The ID of the user."),
  object: z.literal("user").optional().describe("The user object type name."),
})
export type partialUserObjectRequest = z.infer<typeof partialUserObjectRequestSchema>

export const partialRollupValueResponseCommonSchema = z.object({
  function: z.enum(["count", "count_values", "empty", "not_empty", "unique", "show_unique", "percent_empty", "percent_not_empty", "sum", "average", "median", "min", "max", "range", "earliest_date", "latest_date", "date_range", "checked", "unchecked", "percent_checked", "percent_unchecked", "count_per_group", "percent_per_group", "show_original"]).describe("The function used for the rollup, e.g. count, count_values, percent_not_empty, max."),
})
export type partialRollupValueResponseCommon = z.infer<typeof partialRollupValueResponseCommonSchema>

export const numberPartialRollupValueResponseSchema = z.object({
  type: z.literal("number").describe("Always `number`"),
  number: z.number().nullable(),
})
export type numberPartialRollupValueResponse = z.infer<typeof numberPartialRollupValueResponseSchema>

export const datePartialRollupValueResponseSchema = z.object({
  type: z.literal("date").describe("Always `date`"),
  date: dateResponseSchema.nullable(),
})
export type datePartialRollupValueResponse = z.infer<typeof datePartialRollupValueResponseSchema>

export const arrayPartialRollupValueResponseSchema = z.object({
  type: z.literal("array").describe("Always `array`"),
  array: z.array(simpleOrArrayPropertyValueResponseSchema).max(100),
}).meta({ id: 'arrayPartialRollupValueResponse' })
export type arrayPartialRollupValueResponse = z.infer<typeof arrayPartialRollupValueResponseSchema>

export const partialRollupValueResponseSchema = z.union([partialRollupValueResponseCommonSchema.merge(numberPartialRollupValueResponseSchema), partialRollupValueResponseCommonSchema.merge(datePartialRollupValueResponseSchema), partialRollupValueResponseCommonSchema.merge(arrayPartialRollupValueResponseSchema), partialRollupValueResponseCommonSchema.merge(unsupportedPartialRollupValueResponseSchema)]).meta({ id: 'partialRollupValueResponse' })
export type partialRollupValueResponse = z.infer<typeof partialRollupValueResponseSchema>

export const partialRollupPropertyResponseSchema = z.object({
  type: z.literal("rollup").describe("Always `rollup`"),
  rollup: partialRollupValueResponseSchema,
}).meta({ id: 'partialRollupPropertyResponse' })
export type partialRollupPropertyResponse = z.infer<typeof partialRollupPropertyResponseSchema>

export const partialPageObjectResponseSchema = z.object({
  object: z.literal("page").describe("The page object type name."),
  id: z.string().uuid().describe("The ID of the page."),
})
export type partialPageObjectResponse = z.infer<typeof partialPageObjectResponseSchema>

export const partialDatabaseObjectResponseSchema = z.object({
  object: z.literal("database").describe("The database object type name."),
  id: z.string().uuid().describe("The ID of the database."),
})
export type partialDatabaseObjectResponse = z.infer<typeof partialDatabaseObjectResponseSchema>

export const partialDataSourceViewObjectResponseSchema = z.object({
  object: z.literal("view").describe("The object type name."),
  id: z.string().uuid().describe("The ID of the view."),
  parent: z.object({
    type: z.literal("database_id").describe("The parent type."),
    database_id: z.string().uuid().describe("The ID of the parent database."),
  }).describe("The parent database of the view."),
  type: z.enum(["table", "board", "list", "calendar", "timeline", "gallery", "form", "chart", "map", "dashboard"]).describe("The view type."),
})
export type partialDataSourceViewObjectResponse = z.infer<typeof partialDataSourceViewObjectResponseSchema>

export const databasePropertyConfigResponseCommonSchema = z.object({
  id: z.string().describe("The ID of the property."),
  name: z.string().describe("The name of the property."),
  description: propertyDescriptionRequestSchema.nullable().describe("The description of the property."),
})
export type databasePropertyConfigResponseCommon = z.infer<typeof databasePropertyConfigResponseCommonSchema>

export const numberDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("number").describe("Always `number`"),
  number: z.object({
    format: z.string().describe("The number format for the property."),
  }),
})
export type numberDatabasePropertyConfigResponse = z.infer<typeof numberDatabasePropertyConfigResponseSchema>

export const formulaDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("formula").describe("Always `formula`"),
  formula: z.object({
    expression: z.string(),
  }),
})
export type formulaDatabasePropertyConfigResponse = z.infer<typeof formulaDatabasePropertyConfigResponseSchema>

export const multiSelectDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("multi_select").describe("Always `multi_select`"),
  multi_select: z.object({
    options: z.array(selectPropertyResponseSchema),
  }),
})
export type multiSelectDatabasePropertyConfigResponse = z.infer<typeof multiSelectDatabasePropertyConfigResponseSchema>

export const filesDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("files").describe("Always `files`"),
  files: emptyObjectSchema,
})
export type filesDatabasePropertyConfigResponse = z.infer<typeof filesDatabasePropertyConfigResponseSchema>

export const emailDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("email").describe("Always `email`"),
  email: emptyObjectSchema,
})
export type emailDatabasePropertyConfigResponse = z.infer<typeof emailDatabasePropertyConfigResponseSchema>

export const dateDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("date").describe("Always `date`"),
  date: emptyObjectSchema,
})
export type dateDatabasePropertyConfigResponse = z.infer<typeof dateDatabasePropertyConfigResponseSchema>

export const checkboxDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("checkbox").describe("Always `checkbox`"),
  checkbox: emptyObjectSchema,
})
export type checkboxDatabasePropertyConfigResponse = z.infer<typeof checkboxDatabasePropertyConfigResponseSchema>

export const createdByDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("created_by").describe("Always `created_by`"),
  created_by: emptyObjectSchema,
})
export type createdByDatabasePropertyConfigResponse = z.infer<typeof createdByDatabasePropertyConfigResponseSchema>

export const createdTimeDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("created_time").describe("Always `created_time`"),
  created_time: emptyObjectSchema,
})
export type createdTimeDatabasePropertyConfigResponse = z.infer<typeof createdTimeDatabasePropertyConfigResponseSchema>

export const lastEditedByDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("last_edited_by").describe("Always `last_edited_by`"),
  last_edited_by: emptyObjectSchema,
})
export type lastEditedByDatabasePropertyConfigResponse = z.infer<typeof lastEditedByDatabasePropertyConfigResponseSchema>

export const lastEditedTimeDatabasePropertyConfigResponseSchema = z.object({
  type: z.literal("last_edited_time").describe("Always `last_edited_time`"),
  last_edited_time: emptyObjectSchema,
})
export type lastEditedTimeDatabasePropertyConfigResponse = z.infer<typeof lastEditedTimeDatabasePropertyConfigResponseSchema>

export const databasePropertyConfigResponseSchema = z.union([databasePropertyConfigResponseCommonSchema.merge(numberDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(formulaDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(selectDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(multiSelectDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(statusDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(relationDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(rollupDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(uniqueIdDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(titleDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(richTextDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(urlDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(peopleDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(filesDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(emailDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(phoneNumberDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(dateDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(checkboxDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(createdByDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(createdTimeDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(lastEditedByDatabasePropertyConfigResponseSchema), databasePropertyConfigResponseCommonSchema.merge(lastEditedTimeDatabasePropertyConfigResponseSchema)]).meta({ id: 'databasePropertyConfigResponse' })
export type databasePropertyConfigResponse = z.infer<typeof databasePropertyConfigResponseSchema>

export const partialDataSourceObjectResponseSchema = z.object({
  object: z.literal("data_source").describe("The data source object type name."),
  id: z.string().uuid().describe("The ID of the data source."),
  properties: z.record(z.string(), databasePropertyConfigResponseSchema).describe("The properties schema of the data source."),
}).meta({ id: 'partialDataSourceObjectResponse' })
export type partialDataSourceObjectResponse = z.infer<typeof partialDataSourceObjectResponseSchema>

export const partialCommentObjectResponseSchema = z.object({
  object: z.literal("comment").describe("The comment object type name."),
  id: z.string().uuid().describe("The ID of the comment."),
})
export type partialCommentObjectResponse = z.infer<typeof partialCommentObjectResponseSchema>

export const partialBlockObjectResponseSchema = z.object({
  object: z.literal("block"),
  id: z.string().uuid(),
})
export type partialBlockObjectResponse = z.infer<typeof partialBlockObjectResponseSchema>

export const emojiPageIconResponseSchema = z.object({
  type: z.literal("emoji").describe("Type of icon. In this case, an emoji."),
  emoji: z.string().describe("The emoji character used as the icon."),
})
export type emojiPageIconResponse = z.infer<typeof emojiPageIconResponseSchema>

export const filePageIconResponseSchema = z.object({
  type: z.literal("file").describe("Type of icon. In this case, a file."),
  file: z.object({
    url: z.string().describe("The URL of the file."),
    expiry_time: z.string().datetime().describe("The time when the URL will expire."),
  }).describe("The file URL for the icon."),
})
export type filePageIconResponse = z.infer<typeof filePageIconResponseSchema>

export const externalPageIconResponseSchema = z.object({
  type: z.literal("external").describe("Type of icon. In this case, an external URL."),
  external: z.object({
    url: z.string().describe("The URL of the external file or resource."),
  }).describe("The external URL for the icon."),
})
export type externalPageIconResponse = z.infer<typeof externalPageIconResponseSchema>

export const customEmojiPageIconResponseSchema = z.object({
  type: z.literal("custom_emoji").describe("Type of icon. In this case, a custom emoji."),
  custom_emoji: z.object({
    id: z.string().uuid().describe("The ID of the custom emoji."),
    name: z.string().describe("The name of the custom emoji."),
    url: z.string().describe("The URL of the custom emoji."),
  }).describe("The custom emoji details for the icon."),
})
export type customEmojiPageIconResponse = z.infer<typeof customEmojiPageIconResponseSchema>

export const iconPageIconResponseSchema = z.object({
  type: z.literal("icon").describe("Type of icon. In this case, a Notion native icon."),
  icon: z.object({
    name: z.string().describe("The name of the Notion icon (e.g. pizza, meeting, home). See the Notion icon picker for valid names."),
    color: z.enum(["gray", "lightgray", "brown", "yellow", "orange", "green", "blue", "purple", "pink", "red"]).describe("The color variant of the icon. Valid values: gray, lightgray, brown, yellow, orange, green, blue, purple, pink, red."),
  }).describe("The Notion native icon, specified by name and color."),
})
export type iconPageIconResponse = z.infer<typeof iconPageIconResponseSchema>

export const pageIconResponseSchema = z.union([emojiPageIconResponseSchema, filePageIconResponseSchema, externalPageIconResponseSchema, customEmojiPageIconResponseSchema, iconPageIconResponseSchema])
export type pageIconResponse = z.infer<typeof pageIconResponseSchema>

export const contentWithRichTextColorAndIconResponseSchema = z.object({
  rich_text: z.array(richTextItemResponseSchema).max(100),
  color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  icon: pageIconResponseSchema.nullable(),
}).meta({ id: 'contentWithRichTextColorAndIconResponse' })
export type contentWithRichTextColorAndIconResponse = z.infer<typeof contentWithRichTextColorAndIconResponseSchema>

export const paragraphBlockObjectResponseSchema = z.object({
  type: z.literal("paragraph"),
  paragraph: contentWithRichTextColorAndIconResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'paragraphBlockObjectResponse' })
export type paragraphBlockObjectResponse = z.infer<typeof paragraphBlockObjectResponseSchema>

export const idObjectResponseSchema = z.object({
  id: z.string(),
})
export type idObjectResponse = z.infer<typeof idObjectResponseSchema>

const _pagePropertyValueWithIdResponseSchema = z.union([z.union([z.union([idObjectResponseSchema.merge(numberSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(urlSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(selectSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(multiSelectSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(statusSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(dateSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(emailSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(phoneNumberSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(checkboxSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(filesSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(createdBySimplePropertyValueResponseSchema), idObjectResponseSchema.merge(createdTimeSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(lastEditedBySimplePropertyValueResponseSchema), idObjectResponseSchema.merge(lastEditedTimeSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(formulaSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(buttonSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(uniqueIdSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(verificationSimplePropertyValueResponseSchema), idObjectResponseSchema.merge(placeSimplePropertyValueResponseSchema)]), z.union([idObjectResponseSchema.merge(titleArrayBasedPropertyValueResponseSchema), idObjectResponseSchema.merge(richTextArrayBasedPropertyValueResponseSchema), idObjectResponseSchema.merge(peopleArrayBasedPropertyValueResponseSchema), idObjectResponseSchema.merge(relationArrayBasedPropertyValueResponseSchema)])]), idObjectResponseSchema.merge(partialRollupPropertyResponseSchema)]).meta({ id: 'pagePropertyValueWithIdResponse' })

export const pagePropertyValueWithIdResponseSchema: z.ZodType<any> = _pagePropertyValueWithIdResponseSchema
export type pagePropertyValueWithIdResponse = z.infer<typeof pagePropertyValueWithIdResponseSchema>

export const groupObjectRequestSchema = z.object({
  id: idRequestSchema,
  name: z.string().nullable().optional(),
  object: z.literal("group").optional(),
})
export type groupObjectRequest = z.infer<typeof groupObjectRequestSchema>

export const dateRequestSchema = z.object({
  start: z.string().date().describe("The start date of the date object."),
  end: z.string().date().nullable().optional().describe("The end date of the date object, if any."),
  time_zone: timeZoneRequestSchema.nullable().optional().describe("The time zone of the date object, if any. E.g. America/Los_Angeles, Europe/London, etc."),
})
export type dateRequest = z.infer<typeof dateRequestSchema>

export const internalFileRequestSchema = z.object({
  url: z.string(),
  expiry_time: z.string().datetime().optional(),
})
export type internalFileRequest = z.infer<typeof internalFileRequestSchema>

export const internalOrExternalFileWithNameRequestSchema = z.union([z.object({
  file: internalFileRequestSchema,
  name: stringRequestSchema,
  type: z.literal("file").optional(),
}), z.object({
  external: externalFileRequestSchema,
  name: stringRequestSchema,
  type: z.literal("external").optional(),
})])
export type internalOrExternalFileWithNameRequest = z.infer<typeof internalOrExternalFileWithNameRequestSchema>

export const fileUploadWithOptionalNameRequestSchema = z.object({
  file_upload: fileUploadIdRequestSchema,
  type: z.literal("file_upload").optional(),
  name: stringRequestSchema.optional(),
})
export type fileUploadWithOptionalNameRequest = z.infer<typeof fileUploadWithOptionalNameRequestSchema>

export const pagePropertiesRequestSchema = z.record(z.string(), z.union([z.object({
  title: z.array(richTextItemRequestSchema).max(100),
  type: z.literal("title").optional(),
}), z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  type: z.literal("rich_text").optional(),
}), z.object({
  number: z.number().nullable(),
  type: z.literal("number").optional(),
}), z.object({
  url: textRequestSchema.nullable(),
  type: z.literal("url").optional(),
}), z.object({
  select: z.union([z.object({
    id: stringRequestSchema,
    name: textRequestSchema.optional(),
    color: selectColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    description: textRequestSchema.nullable().optional(),
  }), z.object({
    name: textRequestSchema,
    id: stringRequestSchema.optional(),
    color: selectColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    description: textRequestSchema.nullable().optional(),
  })]).nullable(),
  type: z.literal("select").optional(),
}), z.object({
  multi_select: z.array(z.union([z.object({
    id: stringRequestSchema,
    name: textRequestSchema.optional(),
    color: selectColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    description: textRequestSchema.nullable().optional(),
  }), z.object({
    name: textRequestSchema,
    id: stringRequestSchema.optional(),
    color: selectColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    description: textRequestSchema.nullable().optional(),
  })])).max(100),
  type: z.literal("multi_select").optional(),
}), z.object({
  people: z.array(z.union([partialUserObjectRequestSchema, groupObjectRequestSchema])).max(1000),
  type: z.literal("people").optional(),
}), z.object({
  email: stringRequestSchema.nullable(),
  type: z.literal("email").optional(),
}), z.object({
  phone_number: stringRequestSchema.nullable(),
  type: z.literal("phone_number").optional(),
}), z.object({
  date: dateRequestSchema.nullable(),
  type: z.literal("date").optional(),
}), z.object({
  checkbox: z.boolean(),
  type: z.literal("checkbox").optional(),
}), z.object({
  relation: z.array(relationItemPropertyValueResponseSchema).max(100),
  type: z.literal("relation").optional(),
}), z.object({
  files: z.array(z.union([internalOrExternalFileWithNameRequestSchema, fileUploadWithOptionalNameRequestSchema])).max(100),
  type: z.literal("files").optional(),
}), z.object({
  status: z.union([z.object({
    id: stringRequestSchema,
    name: textRequestSchema.optional(),
    color: selectColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    description: textRequestSchema.nullable().optional(),
  }), z.object({
    name: textRequestSchema,
    id: stringRequestSchema.optional(),
    color: selectColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`"),
    description: textRequestSchema.nullable().optional(),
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
})])).meta({ id: 'pagePropertiesRequest' })
export type pagePropertiesRequest = z.infer<typeof pagePropertiesRequestSchema>

export const filePageCoverResponseSchema = z.object({
  type: z.literal("file").describe("Type of cover. In this case, a file."),
  file: z.object({
    url: z.string().describe("The URL of the file."),
    expiry_time: z.string().datetime().describe("The time when the URL will expire."),
  }).describe("The file URL for the cover."),
})
export type filePageCoverResponse = z.infer<typeof filePageCoverResponseSchema>

export const externalPageCoverResponseSchema = z.object({
  type: z.literal("external").describe("Type of cover. In this case, an external URL."),
  external: z.object({
    url: z.string().describe("The URL of the external file or resource."),
  }).describe("The external URL for the cover."),
})
export type externalPageCoverResponse = z.infer<typeof externalPageCoverResponseSchema>

export const pageCoverResponseSchema = z.union([filePageCoverResponseSchema, externalPageCoverResponseSchema])
export type pageCoverResponse = z.infer<typeof pageCoverResponseSchema>

export const customBlockDataSourceResponseSchema = z.object({
  key: z.string(),
  data_source_id: z.string().uuid(),
  property_ids_by_key: z.record(z.string(), z.string()).optional(),
})
export type customBlockDataSourceResponse = z.infer<typeof customBlockDataSourceResponseSchema>

export const pageObjectResponseSchema = z.object({
  object: z.literal("page").describe("The page object type name."),
  id: z.string().uuid().describe("The ID of the page."),
  created_time: z.string().datetime().describe("Date and time when this page was created."),
  last_edited_time: z.string().datetime().describe("Date and time when this page was last edited."),
  in_trash: z.boolean().describe("Whether the page is in trash."),
  is_archived: z.boolean().describe("Whether the page has been archived."),
  is_locked: z.boolean().describe("Whether the page is locked from editing in the Notion app UI."),
  url: z.string().describe("The URL of the Notion page."),
  public_url: z.string().nullable().describe("The public URL of the Notion page, if it has been published to the web."),
  parent: z.union([databaseParentResponseSchema, dataSourceParentResponseSchema, pageIdParentForBlockBasedObjectResponseSchema, blockIdParentForBlockBasedObjectResponseSchema, agentIdParentForBlockBasedObjectResponseSchema, workspaceParentForBlockBasedObjectResponseSchema]).describe("Information about the page's parent."),
  properties: z.record(z.string(), pagePropertyValueWithIdResponseSchema).describe("Property values of this page."),
  icon: pageIconResponseSchema.nullable().describe("Page icon."),
  cover: pageCoverResponseSchema.nullable().describe("Page cover image."),
  created_by: z.object({
    id: idResponseSchema,
    object: z.literal("user").describe("Always `user`"),
  }).describe("User who created the page."),
  last_edited_by: z.object({
    id: idResponseSchema,
    object: z.literal("user").describe("Always `user`"),
  }).describe("User who last edited the page."),
  custom_page: z.object({
    data_sources: z.array(customBlockDataSourceResponseSchema).max(100),
    definition_id: z.string().uuid().optional(),
  }).optional().describe("Definition and data source bindings for a custom page."),
}).meta({ id: 'pageObjectResponse' })
export type pageObjectResponse = z.infer<typeof pageObjectResponseSchema>

export const dataSourceObjectResponseSchema = z.object({
  object: z.literal("data_source").describe("The data source object type name."),
  id: z.string().uuid().describe("The ID of the data source."),
  title: z.array(richTextItemResponseSchema).max(100).describe("The title of the data source."),
  description: z.array(richTextItemResponseSchema).max(100).describe("The description of the data source."),
  parent: z.union([databaseParentResponseSchema, dataSourceParentResponseSchema]).describe("The parent of the data source."),
  database_parent: z.union([pageIdParentForBlockBasedObjectResponseSchema, workspaceParentForBlockBasedObjectResponseSchema, databaseParentResponseSchema, blockIdParentForBlockBasedObjectResponseSchema]).describe("The parent of the data source's containing database. This is typically a page, block, or workspace, but can be another database in the case of wikis."),
  is_inline: z.boolean().describe("Whether the data source is inline."),
  database_type: z.enum(["tasks", "projects", "sprints", "docs", "wiki", "meetings", "meeting_notes", "skills", "github_prs"]).nullable().describe("The type of typed database this data source belongs to, or `null` for a regular data source."),
  in_trash: z.boolean().describe("Whether the data source is in the trash."),
  created_time: z.string().datetime().describe("The time when the data source was created."),
  last_edited_time: z.string().datetime().describe("The time when the data source was last edited."),
  created_by: z.object({
    id: idResponseSchema,
    object: z.literal("user").describe("Always `user`"),
  }).describe("The user who created the data source."),
  last_edited_by: z.object({
    id: idResponseSchema,
    object: z.literal("user").describe("Always `user`"),
  }).describe("The user who last edited the data source."),
  properties: z.record(z.string(), databasePropertyConfigResponseSchema).describe("The properties schema of the data source."),
  icon: pageIconResponseSchema.nullable().describe("The icon of the data source."),
  cover: pageCoverResponseSchema.nullable().describe("The cover of the data source."),
  url: z.string().describe("The URL of the data source."),
  public_url: z.string().nullable().describe("The public URL of the data source if it is publicly accessible."),
  sync_metadata: z.object({
    health: z.union([z.object({
      checks: z.object({
        sync_version_updated_at: z.string(),
        delta_synced_through_at: z.string().optional(),
        last_execution_succeeded_at: z.string().optional(),
      }),
      error: z.object({
        code: z.string(),
        severity: z.enum(["action_required", "degraded", "failing"]),
      }),
      ok: z.literal(false),
      paused: z.boolean(),
      stage: z.enum(["backfilling", "initializing", "steady"]),
    }), z.object({
      checks: z.object({
        sync_version_updated_at: z.string(),
        delta_synced_through_at: z.string().optional(),
        last_execution_succeeded_at: z.string().optional(),
      }),
      ok: z.literal(true),
      paused: z.boolean(),
      stage: z.enum(["backfilling", "initializing", "steady"]),
    }), z.object({
      paused: z.literal(true),
    })]).nullable().optional().describe("Live collection sync health. Null means unavailable, not unhealthy. Missing timestamps are unknown."),
    owner_user_id: z.string().uuid().optional().describe("Notion user who owns the sync credential, included when health is available."),
    resource: z.string().optional().describe("Provider resource synced to this data source, when available."),
    external_database_sync: z.object({
      sync_id: z.string().uuid().describe("The stored sync ID. This is not a credential."),
      provider: z.enum(["github", "jira", "salesforce"]).describe("The sync provider: github (GitHub), jira (Jira), or salesforce (Salesforce)."),
    }).optional().describe("Stored identity of an external database sync."),
    external_collection_type: z.enum(["Jira", "Salesforce"]).optional().describe("The provider of a legacy synced data source: Jira or Salesforce. Values are case-sensitive."),
    sync_id: z.string().uuid().optional().describe("The stored sync ID when provider details are unavailable. This is not a credential."),
    sync_state: z.object({
      syncing: z.union([z.boolean(), z.literal("row_limit_exceeded")]).describe("Stored legacy sync state: true means syncing, false means not syncing, and row_limit_exceeded means the row limit stopped syncing. False does not guarantee a successful sync."),
      last_synced_at: z.string().datetime().optional().describe("Stored legacy sync update time in UTC ISO 8601 format. This does not guarantee that all source changes have been imported."),
      last_sync_checkpoint_at: z.string().datetime().optional().describe("Stored legacy sync checkpoint time in UTC ISO 8601 format."),
      last_sync_heartbeat_at: z.string().datetime().optional().describe("Stored legacy sync heartbeat time in UTC ISO 8601 format."),
    }).optional().describe("Stored state for a legacy synced data source. Missing or invalid timestamps are omitted. This is not a live health check."),
    synced_collection_key: z.string().optional().describe("Opaque, developer-defined collection key for a worker sync. It is not a globally unique ID or a credential. Worker status is not included."),
  }).optional().describe("Sync identity and available health, included when listing or retrieving data sources."),
}).meta({ id: 'dataSourceObjectResponse' })
export type dataSourceObjectResponse = z.infer<typeof dataSourceObjectResponseSchema>

export const pageIdCommentParentResponseSchema = z.object({
  type: z.literal("page_id").describe("Always `page_id`"),
  page_id: idResponseSchema,
})
export type pageIdCommentParentResponse = z.infer<typeof pageIdCommentParentResponseSchema>

export const fileUploadPageCoverRequestSchema = z.object({
  type: z.literal("file_upload").optional().describe("Always `file_upload`"),
  file_upload: z.object({
    id: z.string().describe("ID of a FileUpload object that has the status `uploaded`."),
  }).describe("The file upload for the cover."),
})
export type fileUploadPageCoverRequest = z.infer<typeof fileUploadPageCoverRequestSchema>

export const externalPageCoverRequestSchema = z.object({
  type: z.literal("external").optional().describe("Always `external`"),
  external: z.object({
    url: z.string().describe("The URL of the external file."),
  }).describe("External URL for the cover."),
})
export type externalPageCoverRequest = z.infer<typeof externalPageCoverRequestSchema>

export const numberedListFormatSchema = z.enum(["numbers", "letters", "roman"])
export type numberedListFormat = z.infer<typeof numberedListFormatSchema>

export const contentWithRichTextAndColorAndListResponseSchema = z.object({
  rich_text: z.array(richTextItemResponseSchema).max(100),
  color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  list_start_index: z.number().int().min(1).optional(),
  list_format: numberedListFormatSchema.optional(),
}).meta({ id: 'contentWithRichTextAndColorAndListResponse' })
export type contentWithRichTextAndColorAndListResponse = z.infer<typeof contentWithRichTextAndColorAndListResponseSchema>

export const numberedListItemBlockObjectResponseSchema = z.object({
  type: z.literal("numbered_list_item"),
  numbered_list_item: contentWithRichTextAndColorAndListResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'numberedListItemBlockObjectResponse' })
export type numberedListItemBlockObjectResponse = z.infer<typeof numberedListItemBlockObjectResponseSchema>

export const meetingNotesBlockObjectResponseSchema = z.object({
  type: z.literal("meeting_notes"),
  meeting_notes: transcriptionBlockResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'meetingNotesBlockObjectResponse' })
export type meetingNotesBlockObjectResponse = z.infer<typeof meetingNotesBlockObjectResponseSchema>

export const mediaContentWithUrlResponseSchema = z.object({
  url: textRequestSchema,
})
export type mediaContentWithUrlResponse = z.infer<typeof mediaContentWithUrlResponseSchema>

export const mediaContentWithUrlAndCaptionResponseSchema = z.object({
  url: z.string(),
  caption: z.array(richTextItemResponseSchema).max(100),
}).meta({ id: 'mediaContentWithUrlAndCaptionResponse' })
export type mediaContentWithUrlAndCaptionResponse = z.infer<typeof mediaContentWithUrlAndCaptionResponseSchema>

export const externalMediaContentWithFileNameAndCaptionResponseSchema = z.object({
  type: z.literal("external"),
  external: z.object({
    url: textRequestSchema,
  }),
  caption: z.array(richTextItemResponseSchema).max(100),
  name: z.string(),
}).meta({ id: 'externalMediaContentWithFileNameAndCaptionResponse' })
export type externalMediaContentWithFileNameAndCaptionResponse = z.infer<typeof externalMediaContentWithFileNameAndCaptionResponseSchema>

export const fileMediaContentWithFileNameAndCaptionResponseSchema = z.object({
  type: z.literal("file"),
  file: internalFileResponseSchema,
  caption: z.array(richTextItemResponseSchema).max(100),
  name: z.string(),
}).meta({ id: 'fileMediaContentWithFileNameAndCaptionResponse' })
export type fileMediaContentWithFileNameAndCaptionResponse = z.infer<typeof fileMediaContentWithFileNameAndCaptionResponseSchema>

export const mediaContentWithFileNameAndCaptionResponseSchema = z.union([externalMediaContentWithFileNameAndCaptionResponseSchema, fileMediaContentWithFileNameAndCaptionResponseSchema]).meta({ id: 'mediaContentWithFileNameAndCaptionResponse' })
export type mediaContentWithFileNameAndCaptionResponse = z.infer<typeof mediaContentWithFileNameAndCaptionResponseSchema>

export const mapViewConfigRequestSchema = z.object({
  type: z.literal("map").describe("The view type. Must be \"map\"."),
  height: z.enum(["small", "medium", "large", "extra_large"]).nullable().optional().describe("Map display height. Pass null to clear."),
  map_by: z.string().nullable().optional().describe("Property ID of the location property used to position items on the map. Pass null to clear."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration on map pin cards. Pass null to clear."),
})
export type mapViewConfigRequest = z.infer<typeof mapViewConfigRequestSchema>

export const listViewConfigRequestSchema = z.object({
  type: z.literal("list").describe("The view type. Must be \"list\"."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration. Pass null to clear."),
})
export type listViewConfigRequest = z.infer<typeof listViewConfigRequestSchema>

export const linkToPageBlockObjectResponseSchema = z.object({
  type: z.literal("link_to_page"),
  link_to_page: z.union([z.object({
    type: z.literal("page_id"),
    page_id: idRequestSchema,
  }), z.object({
    type: z.literal("database_id"),
    database_id: idRequestSchema,
  }), z.object({
    type: z.literal("comment_id"),
    comment_id: idRequestSchema,
  })]),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'linkToPageBlockObjectResponse' })
export type linkToPageBlockObjectResponse = z.infer<typeof linkToPageBlockObjectResponseSchema>

export const linkPreviewBlockObjectResponseSchema = z.object({
  type: z.literal("link_preview"),
  link_preview: mediaContentWithUrlResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type linkPreviewBlockObjectResponse = z.infer<typeof linkPreviewBlockObjectResponseSchema>

export const imageBlockObjectResponseSchema = z.object({
  type: z.literal("image"),
  image: mediaContentWithFileAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'imageBlockObjectResponse' })
export type imageBlockObjectResponse = z.infer<typeof imageBlockObjectResponseSchema>

export const headerContentWithRichTextAndColorResponseSchema = z.object({
  rich_text: z.array(richTextItemResponseSchema).max(100),
  color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  is_toggleable: z.boolean(),
}).meta({ id: 'headerContentWithRichTextAndColorResponse' })
export type headerContentWithRichTextAndColorResponse = z.infer<typeof headerContentWithRichTextAndColorResponseSchema>

export const heading4BlockObjectResponseSchema = z.object({
  type: z.literal("heading_4"),
  heading_4: headerContentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'heading4BlockObjectResponse' })
export type heading4BlockObjectResponse = z.infer<typeof heading4BlockObjectResponseSchema>

export const heading3BlockObjectResponseSchema = z.object({
  type: z.literal("heading_3"),
  heading_3: headerContentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'heading3BlockObjectResponse' })
export type heading3BlockObjectResponse = z.infer<typeof heading3BlockObjectResponseSchema>

export const heading2BlockObjectResponseSchema = z.object({
  type: z.literal("heading_2"),
  heading_2: headerContentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'heading2BlockObjectResponse' })
export type heading2BlockObjectResponse = z.infer<typeof heading2BlockObjectResponseSchema>

export const heading1BlockObjectResponseSchema = z.object({
  type: z.literal("heading_1"),
  heading_1: headerContentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'heading1BlockObjectResponse' })
export type heading1BlockObjectResponse = z.infer<typeof heading1BlockObjectResponseSchema>

export const headerContentWithSingleLevelOfChildrenRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  is_toggleable: z.boolean().optional(),
  children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
}).meta({ id: 'headerContentWithSingleLevelOfChildrenRequest' })
export type headerContentWithSingleLevelOfChildrenRequest = z.infer<typeof headerContentWithSingleLevelOfChildrenRequestSchema>

export const coverConfigRequestSchema = z.object({
  type: z.enum(["page_cover", "page_content", "property"]).describe("Source of the cover image."),
  property_id: z.string().optional().describe("Property ID when type is \"property\"."),
})
export type coverConfigRequest = z.infer<typeof coverConfigRequestSchema>

export const galleryViewConfigRequestSchema = z.object({
  type: z.literal("gallery").describe("The view type. Must be \"gallery\"."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration on gallery cards. Pass null to clear."),
  cover: coverConfigRequestSchema.nullable().optional().describe("Cover image configuration for cards. Pass null to clear."),
  cover_size: z.enum(["small", "medium", "large"]).nullable().optional().describe("Size of the cover image on cards. Pass null to clear."),
  cover_aspect: z.enum(["contain", "cover"]).nullable().optional().describe("Aspect ratio mode for cover images. \"contain\" fits the image, \"cover\" fills the area. Pass null to clear."),
  card_layout: z.enum(["list", "compact"]).nullable().optional().describe("Card layout mode. \"list\" shows full cards, \"compact\" shows condensed cards. Pass null to clear."),
})
export type galleryViewConfigRequest = z.infer<typeof galleryViewConfigRequestSchema>

export const formViewConfigRequestSchema = z.object({
  type: z.literal("form").describe("The view type. Must be \"form\"."),
  is_form_closed: z.boolean().nullable().optional().describe("Whether the form is closed for submissions. Pass null to clear."),
  anonymous_submissions: z.boolean().nullable().optional().describe("Whether anonymous (non-logged-in) submissions are allowed. Pass null to clear."),
  submission_permissions: z.enum(["none", "comment_only", "reader", "read_and_write", "editor"]).nullable().optional().describe("Permission level granted to the submitter on the created page after form submission. Pass null to clear."),
})
export type formViewConfigRequest = z.infer<typeof formViewConfigRequestSchema>

export const fileBlockObjectResponseSchema = z.object({
  type: z.literal("file"),
  file: mediaContentWithFileNameAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'fileBlockObjectResponse' })
export type fileBlockObjectResponse = z.infer<typeof fileBlockObjectResponseSchema>

export const expressionObjectResponseSchema = z.object({
  expression: z.string(),
})
export type expressionObjectResponse = z.infer<typeof expressionObjectResponseSchema>

export const equationBlockObjectResponseSchema = z.object({
  type: z.literal("equation"),
  equation: expressionObjectResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type equationBlockObjectResponse = z.infer<typeof equationBlockObjectResponseSchema>

export const embedBlockObjectResponseSchema = z.object({
  type: z.literal("embed"),
  embed: mediaContentWithUrlAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'embedBlockObjectResponse' })
export type embedBlockObjectResponse = z.infer<typeof embedBlockObjectResponseSchema>

export const dividerBlockObjectResponseSchema = z.object({
  type: z.literal("divider"),
  divider: emptyObjectSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type dividerBlockObjectResponse = z.infer<typeof dividerBlockObjectResponseSchema>

export const dataSourceReferenceResponseSchema = z.object({
  id: z.string().uuid().describe("The ID of the data source."),
  name: z.string().describe("The name of the data source."),
  sync_metadata: z.object({
    health: z.union([z.object({
      checks: z.object({
        sync_version_updated_at: z.string(),
        delta_synced_through_at: z.string().optional(),
        last_execution_succeeded_at: z.string().optional(),
      }),
      error: z.object({
        code: z.string(),
        severity: z.enum(["action_required", "degraded", "failing"]),
      }),
      ok: z.literal(false),
      paused: z.boolean(),
      stage: z.enum(["backfilling", "initializing", "steady"]),
    }), z.object({
      checks: z.object({
        sync_version_updated_at: z.string(),
        delta_synced_through_at: z.string().optional(),
        last_execution_succeeded_at: z.string().optional(),
      }),
      ok: z.literal(true),
      paused: z.boolean(),
      stage: z.enum(["backfilling", "initializing", "steady"]),
    }), z.object({
      paused: z.literal(true),
    })]).nullable().optional().describe("Live collection sync health. Null means unavailable, not unhealthy. Missing timestamps are unknown."),
    owner_user_id: z.string().uuid().optional().describe("Notion user who owns the sync credential, included when health is available."),
    resource: z.string().optional().describe("Provider resource synced to this data source, when available."),
    external_database_sync: z.object({
      sync_id: z.string().uuid().describe("The stored sync ID. This is not a credential."),
      provider: z.enum(["github", "jira", "salesforce"]).describe("The sync provider: github (GitHub), jira (Jira), or salesforce (Salesforce)."),
    }).optional().describe("Stored identity of an external database sync."),
    external_collection_type: z.enum(["Jira", "Salesforce"]).optional().describe("The provider of a legacy synced data source: Jira or Salesforce. Values are case-sensitive."),
    sync_id: z.string().uuid().optional().describe("The stored sync ID when provider details are unavailable. This is not a credential."),
    sync_state: z.object({
      syncing: z.union([z.boolean(), z.literal("row_limit_exceeded")]).describe("Stored legacy sync state: true means syncing, false means not syncing, and row_limit_exceeded means the row limit stopped syncing. False does not guarantee a successful sync."),
      last_synced_at: z.string().datetime().optional().describe("Stored legacy sync update time in UTC ISO 8601 format. This does not guarantee that all source changes have been imported."),
      last_sync_checkpoint_at: z.string().datetime().optional().describe("Stored legacy sync checkpoint time in UTC ISO 8601 format."),
      last_sync_heartbeat_at: z.string().datetime().optional().describe("Stored legacy sync heartbeat time in UTC ISO 8601 format."),
    }).optional().describe("Stored state for a legacy synced data source. Missing or invalid timestamps are omitted. This is not a live health check."),
    synced_collection_key: z.string().optional().describe("Opaque, developer-defined collection key for a worker sync. It is not a globally unique ID or a credential. Worker status is not included."),
  }).optional().describe("Sync identity and available health, included when retrieving a database."),
})
export type dataSourceReferenceResponse = z.infer<typeof dataSourceReferenceResponseSchema>

export const databaseObjectResponseSchema = z.object({
  object: z.literal("database").describe("The database object type name."),
  id: z.string().uuid().describe("The ID of the database."),
  title: z.array(richTextItemResponseSchema).max(100).describe("The title of the database."),
  description: z.array(richTextItemResponseSchema).max(100).describe("The description of the database."),
  parent: z.union([pageIdParentForBlockBasedObjectResponseSchema, workspaceParentForBlockBasedObjectResponseSchema, databaseParentResponseSchema, blockIdParentForBlockBasedObjectResponseSchema]).describe("The parent of the database. This is typically a page, block, or workspace, but can be another database in the case of wikis."),
  is_inline: z.boolean().describe("Whether the database is inline."),
  database_type: z.enum(["tasks", "projects", "sprints", "docs", "wiki", "meetings", "meeting_notes", "skills", "github_prs"]).nullable().describe("The type of typed database, such as `tasks`, `projects`, or `skills`, or `null` for a regular database. Create a database accepts `tasks`, `projects`, and `skills`."),
  in_trash: z.boolean().describe("Whether the database is in the trash."),
  is_locked: z.boolean().describe("Whether the database is locked from editing in the Notion app UI."),
  show_data_source_title: z.boolean().describe("Whether the data source title is shown above the database's views, matching the Show data source title toggle in the Notion app. Full-page databases with one data source don't show this title even when this is `true`."),
  created_time: z.string().datetime().describe("The time when the database was created."),
  last_edited_time: z.string().datetime().describe("The time when the database was last edited."),
  data_sources: z.array(dataSourceReferenceResponseSchema).max(100).describe("The data sources of the database."),
  icon: pageIconResponseSchema.nullable().describe("The icon of the database."),
  cover: pageCoverResponseSchema.nullable().describe("The cover of the database."),
  url: z.string().describe("The URL of the database."),
  public_url: z.string().nullable().describe("The public URL of the database if it is publicly accessible."),
}).meta({ id: 'databaseObjectResponse' })
export type databaseObjectResponse = z.infer<typeof databaseObjectResponseSchema>

export const dataSourceViewObjectResponseSchema = z.object({
  object: z.literal("view").describe("The object type name."),
  id: z.string().uuid().describe("The ID of the view."),
  parent: z.object({
    type: z.literal("database_id").describe("The parent type."),
    database_id: z.string().uuid().describe("The ID of the parent database."),
  }).describe("The parent database of the view."),
  name: z.string().describe("The name of the view."),
  type: z.enum(["table", "board", "list", "calendar", "timeline", "gallery", "form", "chart", "map", "dashboard"]).describe("The view type."),
  created_time: z.string().datetime().describe("The time when the view was created."),
  last_edited_time: z.string().datetime().describe("The time when the view was last edited."),
  url: z.string().describe("Canonical deep link to the view in Notion."),
  data_source_id: z.string().nullable().optional().describe("The ID of the data source this view is scoped to, or null for dashboard views."),
  created_by: partialUserObjectResponseSchema.nullable().optional().describe("The user who created the view, or null if not available."),
  last_edited_by: partialUserObjectResponseSchema.nullable().optional().describe("The user who last edited the view, or null if not available."),
  filter: viewFilterResponseSchema.nullable().optional().describe("The filter applied to this view (same shape as data source query filter)."),
  sorts: z.array(viewSortResponseSchema).nullable().optional().describe("The sorts applied to this view (same shape as data source query sorts)."),
  quick_filters: z.record(z.string(), quickFilterConditionResponseSchema.describe("A property filter condition. Same shape as a property filter but without the \"property\" field. For example: { \"select\": { \"equals\": \"High\" } }. An empty object means the quick filter has no criteria yet.")).nullable().optional().describe("Quick filters pinned to the view's filter bar. Keys are property IDs. Values are filter conditions (same shape as a property filter without the property field). Null when no quick filters are set."),
  configuration: viewConfigResponseSchema.nullable().optional().describe("View presentation configuration."),
  dashboard_view_id: z.string().optional().describe("For dashboard widget views, the ID of the parent dashboard view. Only present when this view is a widget inside a dashboard."),
}).meta({ id: 'dataSourceViewObjectResponse' })
export type dataSourceViewObjectResponse = z.infer<typeof dataSourceViewObjectResponseSchema>

export const customBlockInstanceResponseSchema = z.object({
  data_sources: z.array(customBlockDataSourceResponseSchema).max(100),
  title: z.string(),
  definition_id: z.string().uuid().optional(),
})
export type customBlockInstanceResponse = z.infer<typeof customBlockInstanceResponseSchema>

export const customPageBlockObjectResponseSchema = z.object({
  type: z.literal("custom_page"),
  custom_page: customBlockInstanceResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type customPageBlockObjectResponse = z.infer<typeof customPageBlockObjectResponseSchema>

export const customBlockBlockObjectResponseSchema = z.object({
  type: z.literal("custom_block"),
  custom_block: customBlockInstanceResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type customBlockBlockObjectResponse = z.infer<typeof customBlockBlockObjectResponseSchema>

export const contentWithSingleLevelOfChildrenRequestSchema = z.object({
  rich_text: z.array(richTextItemRequestSchema).max(100),
  color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
}).meta({ id: 'contentWithSingleLevelOfChildrenRequest' })
export type contentWithSingleLevelOfChildrenRequest = z.infer<typeof contentWithSingleLevelOfChildrenRequestSchema>

export const blockIdCommentParentResponseSchema = z.object({
  type: z.literal("block_id").describe("Always `block_id`"),
  block_id: idResponseSchema,
})
export type blockIdCommentParentResponse = z.infer<typeof blockIdCommentParentResponseSchema>

export const commentObjectResponseSchema = z.object({
  object: z.literal("comment").describe("The comment object type name."),
  id: z.string().uuid().describe("The ID of the comment."),
  parent: z.union([pageIdCommentParentResponseSchema, blockIdCommentParentResponseSchema]).describe("The parent of the comment."),
  discussion_id: z.string().uuid().describe("The ID of the discussion thread this comment belongs to."),
  created_time: z.string().datetime().describe("The time when the comment was created."),
  last_edited_time: z.string().datetime().describe("The time when the comment was last edited."),
  created_by: z.object({
    id: idResponseSchema,
    object: z.literal("user").describe("Always `user`"),
  }).describe("The user who created the comment."),
  rich_text: z.array(richTextItemResponseSchema).max(100).describe("The rich text content of the comment."),
  display_name: z.object({
    type: z.enum(["custom", "user", "integration"]).describe("One of: `custom`, `user`, `integration`"),
    resolved_name: z.string().nullable(),
  }).describe("The display name of the comment."),
  original_content_deleted: z.boolean().describe("Whether this comment's original content was deleted."),
  has_pending_attachments: z.boolean().describe("Whether any file attachments on this comment are still uploading. Pending files are not listed in `attachments` yet. A `comment.updated` webhook is sent when each upload finishes."),
  attachments: z.array(z.object({
    category: z.enum(["audio", "image", "pdf", "productivity", "video"]).describe("One of: `audio`, `image`, `pdf`, `productivity`, `video`"),
    file: internalFileResponseSchema,
  })).max(100).optional().describe("Any file attachments associated with the comment."),
  property_id: z.string().optional().describe("The ID of the database property the comment is on, for comments on a page property. Matches the property's `id` in the page object. Omitted for other comments."),
}).meta({ id: 'commentObjectResponse' })
export type commentObjectResponse = z.infer<typeof commentObjectResponseSchema>

const _blockObjectWithSingleLevelOfChildrenRequestSchema = z.union([z.object({
  embed: z.union([mediaContentWithUrlAndCaptionRequestSchema, embedFileUploadRequestSchema]),
  type: z.literal("embed").optional(),
  object: z.literal("block").optional(),
}), z.object({
  bookmark: mediaContentWithUrlAndCaptionRequestSchema,
  type: z.literal("bookmark").optional(),
  object: z.literal("block").optional(),
}), z.object({
  image: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("image").optional(),
  object: z.literal("block").optional(),
}), z.object({
  video: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("video").optional(),
  object: z.literal("block").optional(),
}), z.object({
  pdf: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("pdf").optional(),
  object: z.literal("block").optional(),
}), z.object({
  file: mediaContentWithFileNameAndCaptionRequestSchema,
  type: z.literal("file").optional(),
  object: z.literal("block").optional(),
}), z.object({
  audio: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("audio").optional(),
  object: z.literal("block").optional(),
}), z.object({
  code: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    language: languageRequestSchema,
    caption: z.array(richTextItemRequestSchema).max(100).optional(),
  }),
  type: z.literal("code").optional(),
  object: z.literal("block").optional(),
}), z.object({
  equation: contentWithExpressionRequestSchema,
  type: z.literal("equation").optional(),
  object: z.literal("block").optional(),
}), z.object({
  divider: emptyObjectSchema,
  type: z.literal("divider").optional(),
  object: z.literal("block").optional(),
}), z.object({
  breadcrumb: emptyObjectSchema,
  type: z.literal("breadcrumb").optional(),
  object: z.literal("block").optional(),
}), z.object({
  tab: tabRequestWithTabItemChildrenSchema,
  type: z.literal("tab").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table_of_contents: z.object({
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }),
  type: z.literal("table_of_contents").optional(),
  object: z.literal("block").optional(),
}), z.object({
  link_to_page: z.union([z.object({
    page_id: idRequestSchema,
    type: z.literal("page_id").optional(),
  }), z.object({
    database_id: idRequestSchema,
    type: z.literal("database_id").optional(),
  }), z.object({
    comment_id: idRequestSchema,
    type: z.literal("comment_id").optional(),
  })]),
  type: z.literal("link_to_page").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table_row: contentWithTableRowRequestSchema,
  type: z.literal("table_row").optional(),
  object: z.literal("block").optional(),
}), z.object({
  custom_block: customBlockConfigurationRequestSchema,
  type: z.literal("custom_block").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_1: headerContentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("heading_1").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_2: headerContentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("heading_2").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_3: headerContentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("heading_3").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_4: headerContentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("heading_4").optional(),
  object: z.literal("block").optional(),
}), z.object({
  paragraph: paragraphWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("paragraph").optional(),
  object: z.literal("block").optional(),
}), z.object({
  bulleted_list_item: contentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("bulleted_list_item").optional(),
  object: z.literal("block").optional(),
}), z.object({
  numbered_list_item: contentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("numbered_list_item").optional(),
  object: z.literal("block").optional(),
}), z.object({
  quote: contentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("quote").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table: tableRequestWithTableRowChildrenSchema,
  type: z.literal("table").optional(),
  object: z.literal("block").optional(),
}), z.object({
  to_do: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
    checked: z.boolean().optional(),
  }),
  type: z.literal("to_do").optional(),
  object: z.literal("block").optional(),
}), z.object({
  toggle: contentWithSingleLevelOfChildrenRequestSchema,
  type: z.literal("toggle").optional(),
  object: z.literal("block").optional(),
}), z.object({
  template: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
  }),
  type: z.literal("template").optional(),
  object: z.literal("block").optional(),
}), z.object({
  callout: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
    icon: pageIconRequestSchema.optional(),
  }),
  type: z.literal("callout").optional(),
  object: z.literal("block").optional(),
}), z.object({
  synced_block: z.object({
    synced_from: z.object({
      block_id: idRequestSchema,
      type: z.literal("block_id").optional(),
    }).nullable(),
    children: z.array(blockObjectRequestWithoutChildrenSchema).max(100).optional(),
  }),
  type: z.literal("synced_block").optional(),
  object: z.literal("block").optional(),
})]).meta({ id: 'blockObjectWithSingleLevelOfChildrenRequest' })

export const blockObjectWithSingleLevelOfChildrenRequestSchema: z.ZodType<any> = _blockObjectWithSingleLevelOfChildrenRequestSchema
export type blockObjectWithSingleLevelOfChildrenRequest = z.infer<typeof blockObjectWithSingleLevelOfChildrenRequestSchema>

export const columnWithChildrenRequestSchema = z.object({
  children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100),
  width_ratio: z.number().gt(0).lt(1).optional().describe("Ratio between 0 and 1 of the width of this column relative to all columns in the list. If not provided, uses an equal width."),
})
export type columnWithChildrenRequest = z.infer<typeof columnWithChildrenRequestSchema>

export const columnResponseSchema = z.object({
  width_ratio: z.number().optional().describe("Ratio between 0 and 1 of the width of this column relative to all columns in the list. If not provided, uses an equal width."),
})
export type columnResponse = z.infer<typeof columnResponseSchema>

export const columnBlockWithChildrenRequestSchema = z.object({
  column: columnWithChildrenRequestSchema,
  type: z.literal("column").optional(),
  object: z.literal("block").optional(),
})
export type columnBlockWithChildrenRequest = z.infer<typeof columnBlockWithChildrenRequestSchema>

export const columnListRequestSchema = z.object({
  children: z.array(columnBlockWithChildrenRequestSchema).min(2).max(100),
})
export type columnListRequest = z.infer<typeof columnListRequestSchema>

export const columnListBlockObjectResponseSchema = z.object({
  type: z.literal("column_list"),
  column_list: emptyObjectSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type columnListBlockObjectResponse = z.infer<typeof columnListBlockObjectResponseSchema>

export const columnBlockObjectResponseSchema = z.object({
  type: z.literal("column"),
  column: columnResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type columnBlockObjectResponse = z.infer<typeof columnBlockObjectResponseSchema>

export const codeBlockObjectResponseSchema = z.object({
  type: z.literal("code"),
  code: z.object({
    rich_text: z.array(richTextItemResponseSchema).max(100),
    caption: z.array(richTextItemResponseSchema).max(100),
    language: languageRequestSchema,
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'codeBlockObjectResponse' })
export type codeBlockObjectResponse = z.infer<typeof codeBlockObjectResponseSchema>

export const childPageBlockObjectResponseSchema = z.object({
  type: z.literal("child_page"),
  child_page: titleObjectResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type childPageBlockObjectResponse = z.infer<typeof childPageBlockObjectResponseSchema>

export const childDatabaseBlockObjectResponseSchema = z.object({
  type: z.literal("child_database"),
  child_database: titleObjectResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type childDatabaseBlockObjectResponse = z.infer<typeof childDatabaseBlockObjectResponseSchema>

export const chartAggregationRequestSchema = z.object({
  aggregator: z.enum(["count", "count_values", "sum", "average", "median", "min", "max", "range", "unique", "empty", "not_empty", "percent_empty", "percent_not_empty", "checked", "unchecked", "percent_checked", "percent_unchecked", "earliest_date", "latest_date", "date_range"]).describe("The aggregation operator. \"count\" counts all rows and does not require a property_id. All other operators require a property_id."),
  property_id: z.string().optional().describe("The property to aggregate on. Required for all operators except \"count\"."),
})
export type chartAggregationRequest = z.infer<typeof chartAggregationRequestSchema>

export const chartReferenceLineRequestSchema = z.object({
  value: z.number().describe("The y-axis value where the reference line is drawn."),
  label: z.string().describe("Label displayed alongside the reference line."),
  color: z.enum(["gray", "lightgray", "brown", "yellow", "orange", "green", "blue", "purple", "pink", "red"]).describe("Color of the reference line."),
  dash_style: z.enum(["solid", "dash"]).describe("Line style: \"solid\" for a continuous line, \"dash\" for a dashed line."),
  id: z.string().optional().describe("Unique identifier for the reference line. Auto-generated if omitted."),
})
export type chartReferenceLineRequest = z.infer<typeof chartReferenceLineRequestSchema>

export const chartViewConfigRequestSchema = z.object({
  type: z.literal("chart").describe("The view type. Must be \"chart\"."),
  chart_type: z.enum(["column", "bar", "line", "donut", "number"]).describe("The chart type."),
  x_axis: groupByConfigRequestSchema.nullable().optional().describe("X-axis grouping configuration for grouped data mode. Pass null to clear."),
  y_axis: chartAggregationRequestSchema.nullable().optional().describe("Y-axis aggregation for grouped data mode. Pass null to clear."),
  x_axis_property_id: z.string().nullable().optional().describe("Property ID for x-axis values in results mode. Pass null to clear."),
  y_axis_property_id: z.string().nullable().optional().describe("Property ID for y-axis values in results mode. Pass null to clear."),
  value: chartAggregationRequestSchema.nullable().optional().describe("Aggregation for number charts. Pass null to clear."),
  sort: z.enum(["manual", "x_ascending", "x_descending", "y_ascending", "y_descending"]).nullable().optional().describe("Sort order for chart data. Pass null to clear."),
  color_theme: z.enum(["gray", "blue", "yellow", "green", "purple", "teal", "orange", "pink", "red", "auto", "colorful"]).nullable().optional().describe("Color theme. Pass null to clear."),
  height: z.enum(["small", "medium", "large", "extra_large"]).nullable().optional().describe("Chart height. Pass null to clear."),
  hide_empty_groups: z.boolean().nullable().optional().describe("Whether to hide groups with no data. Pass null to clear."),
  legend_position: z.enum(["off", "bottom", "side"]).nullable().optional().describe("Legend position. Pass null to clear."),
  show_data_labels: z.boolean().nullable().optional().describe("Whether to show data labels. Pass null to clear."),
  axis_labels: z.enum(["none", "x_axis", "y_axis", "both"]).nullable().optional().describe("Which axis labels to show. Pass null to clear."),
  grid_lines: z.enum(["none", "horizontal", "vertical", "both"]).nullable().optional().describe("Which grid lines to show. Pass null to clear."),
  cumulative: z.boolean().nullable().optional().describe("Cumulative values (line only). Pass null to clear."),
  smooth_line: z.boolean().nullable().optional().describe("Smooth line curves (line only). Pass null to clear."),
  hide_line_fill_area: z.boolean().nullable().optional().describe("Hide area fill (line only). Pass null to clear."),
  group_style: z.enum(["normal", "percent", "side_by_side"]).nullable().optional().describe("Grouped/stacked bar display style. Pass null to clear."),
  y_axis_min: z.number().nullable().optional().describe("Custom y-axis minimum. Pass null to clear."),
  y_axis_max: z.number().nullable().optional().describe("Custom y-axis maximum. Pass null to clear."),
  donut_labels: z.enum(["none", "value", "name", "name_and_value"]).nullable().optional().describe("Donut slice labels. Pass null to clear."),
  hide_title: z.boolean().nullable().optional().describe("Hide title (number only). Pass null to clear."),
  stack_by: groupByConfigRequestSchema.nullable().optional().describe("Stack-by grouping for stacked/grouped bar charts. Pass null to clear."),
  reference_lines: z.array(chartReferenceLineRequestSchema).nullable().optional().describe("Reference lines on the chart. Pass null to clear."),
  caption: z.string().nullable().optional().describe("Chart caption text. Pass null to clear."),
  color_by_value: z.boolean().nullable().optional().describe("Whether to color chart elements by their numeric value (gradient coloring). Pass null to clear."),
}).meta({ id: 'chartViewConfigRequest' })
export type chartViewConfigRequest = z.infer<typeof chartViewConfigRequestSchema>

export const calloutBlockObjectResponseSchema = z.object({
  type: z.literal("callout"),
  callout: z.object({
    rich_text: z.array(richTextItemResponseSchema).max(100),
    color: apiColorSchema.describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    icon: pageIconResponseSchema.nullable(),
  }),
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'calloutBlockObjectResponse' })
export type calloutBlockObjectResponse = z.infer<typeof calloutBlockObjectResponseSchema>

export const calendarViewConfigRequestSchema = z.object({
  type: z.literal("calendar").describe("The view type. Must be \"calendar\"."),
  date_property_id: z.string().describe("Property ID of the date property used to position items on the calendar."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration on calendar cards. Pass null to clear."),
  view_range: z.enum(["week", "month"]).nullable().optional().describe("Default calendar range. \"week\" shows a week view, \"month\" shows a month view. Pass null to clear."),
  show_weekends: z.boolean().nullable().optional().describe("Whether to show weekend days. Pass null to clear."),
})
export type calendarViewConfigRequest = z.infer<typeof calendarViewConfigRequestSchema>

export const bulletedListItemBlockObjectResponseSchema = z.object({
  type: z.literal("bulleted_list_item"),
  bulleted_list_item: contentWithRichTextAndColorResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'bulletedListItemBlockObjectResponse' })
export type bulletedListItemBlockObjectResponse = z.infer<typeof bulletedListItemBlockObjectResponseSchema>

export const breadcrumbBlockObjectResponseSchema = z.object({
  type: z.literal("breadcrumb"),
  breadcrumb: emptyObjectSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
})
export type breadcrumbBlockObjectResponse = z.infer<typeof breadcrumbBlockObjectResponseSchema>

export const bookmarkBlockObjectResponseSchema = z.object({
  type: z.literal("bookmark"),
  bookmark: mediaContentWithUrlAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'bookmarkBlockObjectResponse' })
export type bookmarkBlockObjectResponse = z.infer<typeof bookmarkBlockObjectResponseSchema>

export const boardViewConfigRequestSchema = z.object({
  type: z.literal("board").describe("The view type. Must be \"board\"."),
  group_by: z.union([selectGroupByConfigRequestSchema, statusGroupByConfigRequestSchema, personGroupByConfigRequestSchema, relationGroupByConfigRequestSchema, dateGroupByConfigRequestSchema, textGroupByConfigRequestSchema, numberGroupByConfigRequestSchema, checkboxGroupByConfigRequestSchema, formulaGroupByConfigRequestSchema]).describe("Group-by configuration for board columns."),
  sub_group_by: groupByConfigRequestSchema.nullable().optional().describe("Secondary group-by configuration for sub-grouping within columns. Pass null to remove sub-grouping."),
  properties: z.array(viewPropertyConfigRequestSchema).nullable().optional().describe("Property visibility and display configuration on cards. Pass null to clear."),
  cover: coverConfigRequestSchema.nullable().optional().describe("Cover image configuration for cards. Pass null to clear."),
  cover_size: z.enum(["small", "medium", "large"]).nullable().optional().describe("Size of the cover image on cards. Pass null to clear."),
  cover_aspect: z.enum(["contain", "cover"]).nullable().optional().describe("Aspect ratio mode for cover images. \"contain\" fits the image, \"cover\" fills the area. Pass null to clear."),
  card_layout: z.enum(["list", "compact"]).nullable().optional().describe("Card layout mode. \"list\" shows full cards, \"compact\" shows condensed cards. Pass null to clear."),
}).meta({ id: 'boardViewConfigRequest' })
export type boardViewConfigRequest = z.infer<typeof boardViewConfigRequestSchema>

export const audioBlockObjectResponseSchema = z.object({
  type: z.literal("audio"),
  audio: mediaContentWithFileAndCaptionResponseSchema,
  parent: parentForBlockBasedObjectResponseSchema,
  object: z.literal("block"),
  id: z.string().uuid(),
  created_time: z.string().datetime(),
  created_by: partialUserObjectResponseSchema,
  last_edited_time: z.string().datetime(),
  last_edited_by: partialUserObjectResponseSchema,
  has_children: z.boolean(),
  in_trash: z.boolean(),
}).meta({ id: 'audioBlockObjectResponse' })
export type audioBlockObjectResponse = z.infer<typeof audioBlockObjectResponseSchema>

const _blockObjectResponseSchema = z.union([paragraphBlockObjectResponseSchema, heading1BlockObjectResponseSchema, heading2BlockObjectResponseSchema, heading3BlockObjectResponseSchema, heading4BlockObjectResponseSchema, bulletedListItemBlockObjectResponseSchema, numberedListItemBlockObjectResponseSchema, quoteBlockObjectResponseSchema, toDoBlockObjectResponseSchema, toggleBlockObjectResponseSchema, templateBlockObjectResponseSchema, syncedBlockBlockObjectResponseSchema, childPageBlockObjectResponseSchema, childDatabaseBlockObjectResponseSchema, equationBlockObjectResponseSchema, codeBlockObjectResponseSchema, calloutBlockObjectResponseSchema, dividerBlockObjectResponseSchema, breadcrumbBlockObjectResponseSchema, tableOfContentsBlockObjectResponseSchema, tabBlockObjectResponseSchema, columnListBlockObjectResponseSchema, columnBlockObjectResponseSchema, linkToPageBlockObjectResponseSchema, tableBlockObjectResponseSchema, tableRowBlockObjectResponseSchema, meetingNotesBlockObjectResponseSchema, customBlockBlockObjectResponseSchema, customPageBlockObjectResponseSchema, embedBlockObjectResponseSchema, bookmarkBlockObjectResponseSchema, imageBlockObjectResponseSchema, videoBlockObjectResponseSchema, pdfBlockObjectResponseSchema, fileBlockObjectResponseSchema, audioBlockObjectResponseSchema, linkPreviewBlockObjectResponseSchema, unsupportedBlockObjectResponseSchema]).meta({ id: 'blockObjectResponse' })

export const blockObjectResponseSchema: z.ZodType<any> = _blockObjectResponseSchema
export type blockObjectResponse = z.infer<typeof blockObjectResponseSchema>

const _blockObjectRequestSchema = z.union([z.object({
  embed: z.union([mediaContentWithUrlAndCaptionRequestSchema, embedFileUploadRequestSchema]),
  type: z.literal("embed").optional(),
  object: z.literal("block").optional(),
}), z.object({
  bookmark: mediaContentWithUrlAndCaptionRequestSchema,
  type: z.literal("bookmark").optional(),
  object: z.literal("block").optional(),
}), z.object({
  image: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("image").optional(),
  object: z.literal("block").optional(),
}), z.object({
  video: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("video").optional(),
  object: z.literal("block").optional(),
}), z.object({
  pdf: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("pdf").optional(),
  object: z.literal("block").optional(),
}), z.object({
  file: mediaContentWithFileNameAndCaptionRequestSchema,
  type: z.literal("file").optional(),
  object: z.literal("block").optional(),
}), z.object({
  audio: mediaContentWithFileAndCaptionRequestSchema,
  type: z.literal("audio").optional(),
  object: z.literal("block").optional(),
}), z.object({
  code: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    language: languageRequestSchema,
    caption: z.array(richTextItemRequestSchema).max(100).optional(),
  }),
  type: z.literal("code").optional(),
  object: z.literal("block").optional(),
}), z.object({
  equation: contentWithExpressionRequestSchema,
  type: z.literal("equation").optional(),
  object: z.literal("block").optional(),
}), z.object({
  divider: emptyObjectSchema,
  type: z.literal("divider").optional(),
  object: z.literal("block").optional(),
}), z.object({
  breadcrumb: emptyObjectSchema,
  type: z.literal("breadcrumb").optional(),
  object: z.literal("block").optional(),
}), z.object({
  tab: tabRequestWithNestedTabItemChildrenSchema,
  type: z.literal("tab").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table_of_contents: z.object({
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
  }),
  type: z.literal("table_of_contents").optional(),
  object: z.literal("block").optional(),
}), z.object({
  link_to_page: z.union([z.object({
    page_id: idRequestSchema,
    type: z.literal("page_id").optional(),
  }), z.object({
    database_id: idRequestSchema,
    type: z.literal("database_id").optional(),
  }), z.object({
    comment_id: idRequestSchema,
    type: z.literal("comment_id").optional(),
  })]),
  type: z.literal("link_to_page").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table_row: contentWithTableRowRequestSchema,
  type: z.literal("table_row").optional(),
  object: z.literal("block").optional(),
}), z.object({
  custom_block: customBlockConfigurationRequestSchema,
  type: z.literal("custom_block").optional(),
  object: z.literal("block").optional(),
}), z.object({
  table: tableRequestWithTableRowChildrenSchema,
  type: z.literal("table").optional(),
  object: z.literal("block").optional(),
}), z.object({
  column_list: columnListRequestSchema,
  type: z.literal("column_list").optional(),
  object: z.literal("block").optional(),
}), z.object({
  column: columnWithChildrenRequestSchema,
  type: z.literal("column").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_1: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    is_toggleable: z.boolean().optional(),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("heading_1").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_2: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    is_toggleable: z.boolean().optional(),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("heading_2").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_3: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    is_toggleable: z.boolean().optional(),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("heading_3").optional(),
  object: z.literal("block").optional(),
}), z.object({
  heading_4: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    is_toggleable: z.boolean().optional(),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("heading_4").optional(),
  object: z.literal("block").optional(),
}), z.object({
  paragraph: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    icon: pageIconRequestSchema.optional(),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("paragraph").optional(),
  object: z.literal("block").optional(),
}), z.object({
  bulleted_list_item: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("bulleted_list_item").optional(),
  object: z.literal("block").optional(),
}), z.object({
  numbered_list_item: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("numbered_list_item").optional(),
  object: z.literal("block").optional(),
}), z.object({
  quote: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("quote").optional(),
  object: z.literal("block").optional(),
}), z.object({
  to_do: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
    checked: z.boolean().optional(),
  }),
  type: z.literal("to_do").optional(),
  object: z.literal("block").optional(),
}), z.object({
  toggle: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("toggle").optional(),
  object: z.literal("block").optional(),
}), z.object({
  template: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("template").optional(),
  object: z.literal("block").optional(),
}), z.object({
  callout: z.object({
    rich_text: z.array(richTextItemRequestSchema).max(100),
    color: apiColorSchema.optional().describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
    icon: pageIconRequestSchema.optional(),
  }),
  type: z.literal("callout").optional(),
  object: z.literal("block").optional(),
}), z.object({
  synced_block: z.object({
    synced_from: z.object({
      block_id: idRequestSchema,
      type: z.literal("block_id").optional(),
    }).nullable(),
    children: z.array(blockObjectWithSingleLevelOfChildrenRequestSchema).max(100).optional(),
  }),
  type: z.literal("synced_block").optional(),
  object: z.literal("block").optional(),
})]).meta({ id: 'blockObjectRequest' })

export const blockObjectRequestSchema: z.ZodType<any> = _blockObjectRequestSchema
export type blockObjectRequest = z.infer<typeof blockObjectRequestSchema>
