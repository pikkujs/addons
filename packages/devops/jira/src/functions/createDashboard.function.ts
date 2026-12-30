// Dashboards — This resource represents dashboards. Use it to obtain the details of dashboards as well as get, create, update, or remove item properties and gadgets from dashboards.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError } from '@pikku/core/errors'
import { DashboardSchema, SharePermissionSchema } from '../jira.types.js'

export const CreateDashboardInput = z.object({
  extendAdminPermissions: z.boolean().optional().default(false).describe("Whether admin level permissions are used. It should only be true if the user has *Administer Jira* [global permission](https://confluence.atlassian.com/x/x4dKLg)"),
  description: z.string().optional().describe("The description of the dashboard."),
  editPermissions: z.array(SharePermissionSchema).describe("The edit permissions for the dashboard."),
  name: z.string().describe("The name of the dashboard."),
  sharePermissions: z.array(SharePermissionSchema).describe("The share permissions for the dashboard."),
})

export const CreateDashboardOutput = DashboardSchema

export const createDashboard = pikkuSessionlessFunc({
  description: "Creates a dashboard.\n\n**[Permissions](#permissions) required:** None.",
  input: CreateDashboardInput,
  output: CreateDashboardOutput,
  errors: [BadRequestError, UnauthorizedError],
  func: async ({ jira }, data) => {
    return jira.call("POST", "/rest/api/3/dashboard", data) as any
  },
})
