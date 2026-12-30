// Views — View endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'
import { boardViewConfigRequestSchema, calendarViewConfigRequestSchema, chartViewConfigRequestSchema, dataSourceViewObjectResponseSchema, formViewConfigRequestSchema, galleryViewConfigRequestSchema, listViewConfigRequestSchema, mapViewConfigRequestSchema, partialDataSourceViewObjectResponseSchema, quickFilterConditionRequestSchema, tableViewConfigRequestSchema, timelineViewConfigRequestSchema, viewFilterRequestSchema } from '../notion.types.js'

const viewPropertySortRequestSchema = z.object({
  property: z.string().describe("Property name or ID to sort by."),
  direction: z.enum(["ascending", "descending"]).describe("Sort direction."),
})

export const UpdateAViewInput = z.object({
  view_id: z.string().describe("ID of a Notion view."),
  "Notion-Version": z.enum(["2026-03-11", "2026-12-01"]).optional().describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-12-01`."),
  name: z.string().optional().describe("New name for the view."),
  filter: viewFilterRequestSchema.nullable().optional().describe("Filter to apply to the view. Uses the same format as the data source query filter. Pass null to clear the filter."),
  sorts: z.array(z.object({
    property: z.string().describe("Property name or ID to sort by."),
    direction: z.enum(["ascending", "descending"]).describe("Sort direction."),
  })).max(100).nullable().optional().describe("Property sorts to apply to the view. Only property-based sorts are supported. Pass null to clear the sorts."),
  quick_filters: z.record(z.string(), quickFilterConditionRequestSchema.nullable()).nullable().optional().describe("Quick filters for the view's filter bar. Keys are property names or IDs. Set a key to a filter condition to add/update that quick filter. Set a key to null to remove it. Pass null for the entire field to clear all quick filters. Unmentioned quick filters are preserved."),
  configuration: z.union([tableViewConfigRequestSchema, boardViewConfigRequestSchema, calendarViewConfigRequestSchema, timelineViewConfigRequestSchema, galleryViewConfigRequestSchema, listViewConfigRequestSchema, mapViewConfigRequestSchema, formViewConfigRequestSchema, chartViewConfigRequestSchema]).optional().describe("View presentation configuration. The type field must match the view type. Individual nullable fields within the configuration can be set to null to clear them."),
})

export const UpdateAViewOutput = z.union([partialDataSourceViewObjectResponseSchema, dataSourceViewObjectResponseSchema])

export const updateAView = pikkuSessionlessFunc({
  description: "Update a view",
  input: UpdateAViewInput,
  output: UpdateAViewOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("PATCH", "/v1/views/{view_id}", data) as any
  },
})
