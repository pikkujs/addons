// Filters — This resource represents [filters](https://confluence.atlassian.com/x/eQiiLQ). Use it to get, create, update, or delete filters. Also use it to configure the columns for a filter and set favorite filters.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError } from '@pikku/core/errors'
import { FilterSchema, SharePermissionSchema } from '../jira.types.js'

export const CreateFilterInput = z.object({
  expand: z.string().optional().describe("Use [expand](#expansion) to include additional information about filter in the response. This parameter accepts a comma-separated list. Expand options include:\n\n *  `sharedUsers` Returns the users that the filter is shared with. This includes users that can browse projects that the filter is shared with. If you don't specify `sharedUsers`, then the `sharedUsers` object is returned but it doesn't list any users. The list of users returned is limited to 1000, to access additional users append `[start-index:end-index]` to the expand request. For example, to access the next 1000 users, use `?expand=sharedUsers[1001:2000]`.\n *  `subscriptions` Returns the users that are subscribed to the filter. If you don't specify `subscriptions`, the `subscriptions` object is returned but it doesn't list any subscriptions. The list of subscriptions returned is limited to 1000, to access additional subscriptions append `[start-index:end-index]` to the expand request. For example, to access the next 1000 subscriptions, use `?expand=subscriptions[1001:2000]`."),
  overrideSharePermissions: z.boolean().optional().default(false).describe("EXPERIMENTAL: Whether share permissions are overridden to enable filters with any share permissions to be created. Available to users with *Administer Jira* [global permission](https://confluence.atlassian.com/x/x4dKLg)."),
  description: z.string().optional().describe("A description of the filter."),
  editPermissions: z.array(SharePermissionSchema).optional().describe("The groups and projects that can edit the filter."),
  favourite: z.boolean().optional().describe("Whether the filter is selected as a favorite."),
  jql: z.string().optional().describe("The JQL query for the filter. For example, *project = SSP AND issuetype = Bug*."),
  name: z.string().describe("The name of the filter. Must be unique."),
  sharePermissions: z.array(SharePermissionSchema).optional().describe("The groups and projects that the filter is shared with."),
})

export const CreateFilterOutput = FilterSchema

export const createFilter = pikkuSessionlessFunc({
  description: "Creates a filter. The filter is shared according to the [default share scope](#api-rest-api-3-filter-post). The filter is not selected as a favorite.\n\n**[Permissions](#permissions) required:** Permission to access Jira.",
  input: CreateFilterInput,
  output: CreateFilterOutput,
  errors: [BadRequestError, UnauthorizedError],
  func: async ({ jira }, data) => {
    return jira.call("POST", "/rest/api/3/filter", data) as any
  },
})
