// Dashboards — This resource represents dashboards. Use it to obtain the details of dashboards as well as get, create, update, or remove item properties and gadgets from dashboards.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, NotFoundError } from '@pikku/core/errors'
import { DashboardSchema, SharePermissionSchema } from '../jira.types.js'

export const UpdateDashboardInput = z.object({
  id: z.string().describe("The ID of the dashboard to update."),
  extendAdminPermissions: z.boolean().optional().default(false).describe("Whether admin level permissions are used. It should only be true if the user has *Administer Jira* [global permission](https://confluence.atlassian.com/x/x4dKLg)"),
  description: z.string().optional().describe("The description of the dashboard."),
  editPermissions: z.array(SharePermissionSchema).describe("The edit permissions for the dashboard."),
  name: z.string().describe("The name of the dashboard."),
  sharePermissions: z.array(SharePermissionSchema).describe("The share permissions for the dashboard."),
})

export const UpdateDashboardOutput = DashboardSchema

export const updateDashboard = pikkuSessionlessFunc({
  description: "Updates a dashboard, replacing all the dashboard details with those provided.\n\n**[Permissions](#permissions) required:** None\n\nThe dashboard to be updated must be owned by the user.",
  input: UpdateDashboardInput,
  output: UpdateDashboardOutput,
  errors: [BadRequestError, UnauthorizedError, NotFoundError],
  func: async ({ jira }, data) => {
    return jira.call("PUT", "/rest/api/3/dashboard/{id}", data) as any
  },
})
