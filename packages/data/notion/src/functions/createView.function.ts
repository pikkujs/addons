// Views — View endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { boardViewConfigRequestSchema, calendarViewConfigRequestSchema, chartViewConfigRequestSchema, dataSourceViewObjectResponseSchema, formViewConfigRequestSchema, galleryViewConfigRequestSchema, groupFilterOperatorArraySchema, listViewConfigRequestSchema, mapViewConfigRequestSchema, partialDataSourceViewObjectResponseSchema, propertyFilterSchema, quickFilterConditionRequestSchema, tableViewConfigRequestSchema, timelineViewConfigRequestSchema, timestampCreatedTimeFilterSchema, timestampLastEditedTimeFilterSchema, viewSortRequestSchema } from '../notion.types.js'

export const CreateViewInput = z.object({
  "Notion-Version": z.enum(["2026-03-11", "2026-12-01"]).optional().describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-12-01`."),
  data_source_id: z.string().describe("The ID of the data source this view should be scoped to."),
  name: z.string().describe("The name of the view."),
  type: z.enum(["table", "board", "list", "calendar", "timeline", "gallery", "form", "chart", "map", "dashboard"]).describe("The type of view to create."),
  database_id: z.string().optional().describe("The ID of the database to create a view in. Mutually exclusive with view_id and create_database."),
  view_id: z.string().optional().describe("The ID of a dashboard view to add this view to as a widget. Mutually exclusive with database_id and create_database."),
  filter: z.union([z.union([z.object({
    or: groupFilterOperatorArraySchema,
  }), z.object({
    and: groupFilterOperatorArraySchema,
  })]), propertyFilterSchema, z.union([timestampCreatedTimeFilterSchema, timestampLastEditedTimeFilterSchema])]).optional().describe("Filter to apply to the view. Uses the same format as the data source query filter. Simple property filters appear in the view's filter bar. For example, a status filter can exclude several values with does_not_equal."),
  sorts: z.array(viewSortRequestSchema).max(100).optional().describe("Property sorts to save on the view. Timestamp sorts are accepted but are not saved."),
  quick_filters: z.record(z.string(), quickFilterConditionRequestSchema.describe("A property filter condition. The quick filter key identifies the property. Pass an empty object to add the property to the filter bar without criteria.")).optional().describe("Quick filters to pin in the view's filter bar. Keys are property names or IDs. Values are filter conditions (same shape as a property filter but without the property field). Each quick filter appears as a clickable pill above the view, independent of the advanced filter."),
  create_database: z.object({
    parent: z.object({
      type: z.literal("page_id").describe("The parent type. Must be \"page_id\"."),
      page_id: z.string().describe("The ID of the page to create the database on."),
    }).describe("The parent page for the new linked database block."),
    position: z.object({
      type: z.literal("after_block").describe("Position type. \"after_block\" places the new database after the specified block in the page."),
      block_id: z.string().describe("The ID of an existing block in the page. The new database will be placed after this block."),
    }).optional().describe("Where to place the new database block within the parent page. Defaults to appending at the end."),
    show_data_source_title: z.boolean().optional().describe("Whether to show the data source title above the new linked database's views. Defaults to true."),
  }).optional().describe("Create a new linked database block on a page and add the view to it. Mutually exclusive with database_id and view_id."),
  configuration: z.union([tableViewConfigRequestSchema, boardViewConfigRequestSchema, calendarViewConfigRequestSchema, timelineViewConfigRequestSchema, galleryViewConfigRequestSchema, listViewConfigRequestSchema, mapViewConfigRequestSchema, formViewConfigRequestSchema, chartViewConfigRequestSchema]).optional().describe("View presentation configuration. The type field must match the view type."),
  position: z.union([z.object({
    type: z.literal("start").describe("Position type. \"start\" places the view as the first tab."),
  }), z.object({
    type: z.literal("end").describe("Position type. \"end\" places the view as the last tab."),
  }), z.object({
    type: z.literal("after_view").describe("Position type. \"after_view\" places the new view immediately after the specified view."),
    view_id: z.string().describe("The ID of an existing view in the database. The new view will be placed after this view."),
  })]).optional().describe("Where to place the new view in the database's view tab bar. Only applicable when database_id is provided. Defaults to \"end\" (append)."),
  placement: z.union([z.object({
    type: z.literal("new_row").describe("Placement type. \"new_row\" creates a new row containing the widget."),
    row_index: z.number().int().min(0).optional().describe("The 0-based row position to insert the new row at. If omitted, the new row is appended at the end."),
  }), z.object({
    type: z.literal("existing_row").describe("Placement type. \"existing_row\" adds the widget to an existing row (side-by-side with other widgets)."),
    row_index: z.number().int().min(0).describe("The 0-based index of the existing row to add the widget to."),
  })]).optional().describe("Where to place the new widget in a dashboard view. Only applicable when view_id is provided. Defaults to creating a new row at the end."),
})

export const CreateViewOutput = z.union([partialDataSourceViewObjectResponseSchema, dataSourceViewObjectResponseSchema])

export const createView = pikkuSessionlessFunc({
  description: "Create a view",
  input: CreateViewInput,
  output: CreateViewOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/views", data) as any
  },
})
