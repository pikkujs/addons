// issues — Interact with GitHub Issues.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { addedtoprojectissueeventSchema, blockedbyaddedissueeventSchema, blockedbyremovedissueeventSchema, blockingaddedissueeventSchema, blockingremovedissueeventSchema, convertednotetoissueissueeventSchema, demilestonedissueeventSchema, integrationSchema, issuetypeaddedissueeventSchema, issuetypechangedissueeventSchema, issuetyperemovedissueeventSchema, labeledissueeventSchema, lockedissueeventSchema, milestonedissueeventSchema, movedcolumninprojectissueeventSchema, nullableintegrationSchema, nullableissueeventintentSchema, parentissueaddedissueeventSchema, parentissueremovedissueeventSchema, removedfromprojectissueeventSchema, renamedissueeventSchema, reviewdismissedissueeventSchema, reviewrequestedissueeventSchema, reviewrequestremovedissueeventSchema, simpleuserSchema, subissueaddedissueeventSchema, subissueremovedissueeventSchema, unlabeledissueeventSchema } from '../github.types.js'

export const IssuesListEventsInput = z.object({
  owner: z.string().describe("The account owner of the repository. The name is not case sensitive."),
  repo: z.string().describe("The name of the repository. The name is not case sensitive."),
  issue_number: z.number().int().describe("The number that identifies the issue."),
  per_page: z.number().int().optional().default(30).describe("The number of results per page (max 100)."),
  page: z.number().int().optional().default(1).describe("Page number of the results to fetch."),
})

export const IssuesListEventsOutput = z.array(z.union([labeledissueeventSchema, unlabeledissueeventSchema, z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: integrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  assignee: simpleuserSchema.describe("A GitHub user."),
  assigner: simpleuserSchema.describe("A GitHub user."),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Assigned Issue Event"), z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  assignee: simpleuserSchema.describe("A GitHub user."),
  assigner: simpleuserSchema.describe("A GitHub user."),
}).describe("Unassigned Issue Event"), milestonedissueeventSchema, demilestonedissueeventSchema, renamedissueeventSchema, reviewrequestedissueeventSchema, reviewrequestremovedissueeventSchema, reviewdismissedissueeventSchema, lockedissueeventSchema, addedtoprojectissueeventSchema, movedcolumninprojectissueeventSchema, removedfromprojectissueeventSchema, convertednotetoissueissueeventSchema, issuetypeaddedissueeventSchema, issuetyperemovedissueeventSchema, issuetypechangedissueeventSchema, subissueaddedissueeventSchema, subissueremovedissueeventSchema, parentissueaddedissueeventSchema, parentissueremovedissueeventSchema, blockedbyaddedissueeventSchema, blockedbyremovedissueeventSchema, blockingaddedissueeventSchema, blockingremovedissueeventSchema]).describe("Issue Event for Issue"))

export const issuesListEvents = pikkuSessionlessFunc({
  input: IssuesListEventsInput,
  output: IssuesListEventsOutput,
  func: async ({ github }, data) => {
    return github.call("GET", "/repos/{owner}/{repo}/issues/{issue_number}/events", data) as any
  },
})
