// Dashboards — This resource represents dashboards. Use it to obtain the details of dashboards as well as get, create, update, or remove item properties and gadgets from dashboards.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, NotFoundError } from '@pikku/core/errors'
import { DashboardSchema, SharePermissionSchema } from '../jira.types.js'

export const CopyDashboardInput = z.object({
  id: z.string(),
  extendAdminPermissions: z.boolean().optional().default(false).describe("Whether admin level permissions are used. It should only be true if the user has *Administer Jira* [global permission](https://confluence.atlassian.com/x/x4dKLg)"),
  description: z.string().optional().describe("The description of the dashboard."),
  editPermissions: z.array(SharePermissionSchema).describe("The edit permissions for the dashboard."),
  name: z.string().describe("The name of the dashboard."),
  sharePermissions: z.array(SharePermissionSchema).describe("The share permissions for the dashboard."),
})

export const CopyDashboardOutput = DashboardSchema

export const copyDashboard = pikkuSessionlessFunc({
  description: "Copies a dashboard. Any values provided in the `dashboard` parameter replace those in the copied dashboard.\n\n**[Permissions](#permissions) required:** None\n\nThe dashboard to be copied must be owned by or shared with the user.",
  input: CopyDashboardInput,
  output: CopyDashboardOutput,
  errors: [BadRequestError, UnauthorizedError, NotFoundError],
  func: async ({ jira }, data) => {
    return jira.call("POST", "/rest/api/3/dashboard/{id}/copy", data) as any
  },
})
