// codespaces — Endpoints to manage Codespaces using the REST API.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { UnauthorizedError, ForbiddenError, NotFoundError, UnprocessableContentError } from '@pikku/core/errors'
import { fullrepositorySchema, nullablecodespacemachineSchema, simpleuserSchema } from '../github.types.js'

export const CodespacesPublishForAuthenticatedUserInput = z.object({
  codespace_name: z.string().describe("The name of the codespace."),
  name: z.string().optional().describe("A name for the new repository."),
  private: z.boolean().optional().default(false).describe("Whether the new repository should be private."),
})

export const CodespacesPublishForAuthenticatedUserOutput = z.object({
  id: z.number().int(),
  name: z.string().describe("Automatically generated name of this codespace."),
  display_name: z.string().nullable().optional().describe("Display name for this codespace."),
  environment_id: z.string().nullable().describe("UUID identifying this codespace's environment."),
  owner: simpleuserSchema.describe("A GitHub user."),
  billable_owner: simpleuserSchema.describe("A GitHub user."),
  repository: fullrepositorySchema.describe("Full Repository"),
  machine: nullablecodespacemachineSchema.nullable().describe("A description of the machine powering a codespace."),
  devcontainer_path: z.string().nullable().optional().describe("Path to devcontainer.json from repo root used to create Codespace."),
  prebuild: z.boolean().nullable().describe("Whether the codespace was created from a prebuild."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  last_used_at: z.string().datetime().describe("Last known time this codespace was started."),
  state: z.enum(["Unknown", "Created", "Queued", "Provisioning", "Available", "Awaiting", "Unavailable", "Deleted", "Moved", "Shutdown", "Archived", "Starting", "ShuttingDown", "Failed", "Exporting", "Updating", "Rebuilding"]).describe("State of this codespace."),
  url: z.string().url().describe("API URL for this codespace."),
  git_status: z.object({
    ahead: z.number().int().optional().describe("The number of commits the local repository is ahead of the remote."),
    behind: z.number().int().optional().describe("The number of commits the local repository is behind the remote."),
    has_unpushed_changes: z.boolean().optional().describe("Whether the local repository has unpushed changes."),
    has_uncommitted_changes: z.boolean().optional().describe("Whether the local repository has uncommitted changes."),
    ref: z.string().optional().describe("The current branch (or SHA if in detached HEAD state) of the local repository."),
  }).describe("Details about the codespace's git repository."),
  location: z.enum(["EastUs", "SouthEastAsia", "WestEurope", "WestUs2"]).describe("The initally assigned location of a new codespace."),
  idle_timeout_minutes: z.number().int().nullable().describe("The number of minutes of inactivity after which this codespace will be automatically stopped."),
  web_url: z.string().url().describe("URL to access this codespace on the web."),
  machines_url: z.string().url().describe("API URL to access available alternate machine types for this codespace."),
  start_url: z.string().url().describe("API URL to start this codespace."),
  stop_url: z.string().url().describe("API URL to stop this codespace."),
  publish_url: z.string().url().nullable().optional().describe("API URL to publish this codespace to a new repository."),
  pulls_url: z.string().url().nullable().describe("API URL for the Pull Request associated with this codespace, if any."),
  recent_folders: z.array(z.string()),
  runtime_constraints: z.object({
    allowed_port_privacy_settings: z.array(z.string()).nullable().optional().describe("The privacy settings a user can select from when forwarding a port."),
  }).optional(),
  pending_operation: z.boolean().nullable().optional().describe("Whether or not a codespace has a pending async operation. This would mean that the codespace is temporarily unavailable. The only thing that you can do with a codespace in this state is delete it."),
  pending_operation_disabled_reason: z.string().nullable().optional().describe("Text to show user when codespace is disabled by a pending operation"),
  idle_timeout_notice: z.string().nullable().optional().describe("Text to show user when codespace idle timeout minutes has been overriden by an organization policy"),
  retention_period_minutes: z.number().int().nullable().optional().describe("Duration in minutes after codespace has gone idle in which it will be deleted. Must be integer minutes between 0 and 43200 (30 days)."),
  retention_expires_at: z.string().datetime().nullable().optional().describe("When a codespace will be auto-deleted based on the \"retention_period_minutes\" and \"last_used_at\""),
})

export const codespacesPublishForAuthenticatedUser = pikkuSessionlessFunc({
  description: "Publishes an unpublished codespace, creating a new repository and assigning it to the codespace.\n\nThe codespace's token is granted write permissions to the repository, allowing the user to push their changes.\n\nThis will fail for a codespace that is already published, meaning it has an associated repository.\n\nYou must authenticate using a personal access token with the `codespace` scope to use this endpoint.\n\nGitHub Apps must have write access to the `codespaces` repository permission to use this endpoint.",
  input: CodespacesPublishForAuthenticatedUserInput,
  output: CodespacesPublishForAuthenticatedUserOutput,
  errors: [UnauthorizedError, ForbiddenError, NotFoundError, UnprocessableContentError],
  func: async ({ github }, data) => {
    return github.call("POST", "/user/codespaces/{codespace_name}/publish", data) as any
  },
})
