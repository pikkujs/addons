// issues — Interact with GitHub Issues.

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { NotFoundError } from '@pikku/core/errors'
import { addedtoprojectissueeventSchema, blockedbyaddedissueeventSchema, blockedbyremovedissueeventSchema, blockingaddedissueeventSchema, blockingremovedissueeventSchema, commitcommentSchema, convertednotetoissueissueeventSchema, demilestonedissueeventSchema, issueSchema, issuetypeaddedissueeventSchema, issuetypechangedissueeventSchema, issuetyperemovedissueeventSchema, labeledissueeventSchema, lockedissueeventSchema, milestonedissueeventSchema, movedcolumninprojectissueeventSchema, nullableintegrationSchema, nullableissueeventintentSchema, nullablepinnedissuecommentSchema, parentissueaddedissueeventSchema, parentissueremovedissueeventSchema, pullrequestreviewcommentSchema, reactionrollupSchema, removedfromprojectissueeventSchema, renamedissueeventSchema, reviewdismissedissueeventSchema, reviewrequestedissueeventSchema, reviewrequestremovedissueeventSchema, simpleuserSchema, subissueaddedissueeventSchema, subissueremovedissueeventSchema, unlabeledissueeventSchema } from '../github.types.js'

export const IssuesListEventsForTimelineInput = z.object({
  owner: z.string().describe("The account owner of the repository. The name is not case sensitive."),
  repo: z.string().describe("The name of the repository. The name is not case sensitive."),
  issue_number: z.number().int().describe("The number that identifies the issue."),
  per_page: z.number().int().optional().default(30).describe("The number of results per page (max 100)."),
  page: z.number().int().optional().default(1).describe("Page number of the results to fetch."),
})

export const IssuesListEventsForTimelineOutput = z.array(z.union([labeledissueeventSchema, unlabeledissueeventSchema, milestonedissueeventSchema, demilestonedissueeventSchema, renamedissueeventSchema, reviewrequestedissueeventSchema, reviewrequestremovedissueeventSchema, reviewdismissedissueeventSchema, lockedissueeventSchema, addedtoprojectissueeventSchema, movedcolumninprojectissueeventSchema, removedfromprojectissueeventSchema, convertednotetoissueissueeventSchema, z.object({
  event: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  id: z.number().int().describe("Unique identifier of the issue comment"),
  node_id: z.string(),
  url: z.string().url().describe("URL for the issue comment"),
  body: z.string().optional().describe("Contents of the issue comment"),
  body_text: z.string().optional(),
  body_html: z.string().optional(),
  html_url: z.string().url(),
  user: simpleuserSchema.describe("A GitHub user."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  issue_url: z.string().url(),
  author_association: z.enum(["COLLABORATOR", "CONTRIBUTOR", "FIRST_TIMER", "FIRST_TIME_CONTRIBUTOR", "MANNEQUIN", "MEMBER", "NONE", "OWNER"]).describe("How the author is associated with the repository.").describe("How the author is associated with the repository."),
  performed_via_github_app: nullableintegrationSchema.nullable().optional().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  reactions: reactionrollupSchema.optional(),
  pin: nullablepinnedissuecommentSchema.nullable().optional().describe("Context around who pinned an issue comment and when it was pinned."),
  minimized: z.object({
    reason: z.string().nullable().describe("The reason the comment was minimized."),
  }).nullable().describe("Details about why an issue comment was minimized.").nullable().optional().describe("Details about why an issue comment was minimized."),
}).describe("Timeline Comment Event"), z.object({
  event: z.string(),
  actor: simpleuserSchema.optional().describe("A GitHub user."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  source: z.object({
    type: z.string().optional(),
    issue: issueSchema.optional().describe("Issues are a great way to keep track of tasks, enhancements, and bugs for your projects."),
  }),
}).describe("Timeline Cross Referenced Event"), z.object({
  event: z.string().optional(),
  sha: z.string().describe("SHA for the commit"),
  node_id: z.string(),
  url: z.string().url(),
  author: z.object({
    date: z.string().datetime().describe("Timestamp of the commit"),
    email: z.string().describe("Git email address of the user"),
    name: z.string().describe("Name of the git user"),
  }).describe("Identifying information for the git-user"),
  committer: z.object({
    date: z.string().datetime().describe("Timestamp of the commit"),
    email: z.string().describe("Git email address of the user"),
    name: z.string().describe("Name of the git user"),
  }).describe("Identifying information for the git-user"),
  message: z.string().describe("Message describing the purpose of the commit"),
  tree: z.object({
    sha: z.string().describe("SHA for the commit"),
    url: z.string().url(),
  }),
  parents: z.array(z.object({
    sha: z.string().describe("SHA for the commit"),
    url: z.string().url(),
    html_url: z.string().url(),
  })),
  verification: z.object({
    verified: z.boolean(),
    reason: z.string(),
    signature: z.string().nullable(),
    payload: z.string().nullable(),
    verified_at: z.string().nullable(),
  }),
  html_url: z.string().url(),
}).describe("Timeline Committed Event"), z.object({
  event: z.string(),
  id: z.number().int().describe("Unique identifier of the review"),
  node_id: z.string(),
  user: simpleuserSchema.describe("A GitHub user."),
  body: z.string().nullable().describe("The text of the review."),
  state: z.string(),
  html_url: z.string().url(),
  pull_request_url: z.string().url(),
  _links: z.object({
    html: z.object({
      href: z.string(),
    }),
    pull_request: z.object({
      href: z.string(),
    }),
  }),
  submitted_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().nullable().optional(),
  commit_id: z.string().describe("A commit SHA for the review."),
  body_html: z.string().optional(),
  body_text: z.string().optional(),
  author_association: z.enum(["COLLABORATOR", "CONTRIBUTOR", "FIRST_TIMER", "FIRST_TIME_CONTRIBUTOR", "MANNEQUIN", "MEMBER", "NONE", "OWNER"]).describe("How the author is associated with the repository.").describe("How the author is associated with the repository."),
}).describe("Timeline Reviewed Event"), z.object({
  event: z.string().optional(),
  node_id: z.string().optional(),
  comments: z.array(pullrequestreviewcommentSchema).optional(),
}).describe("Timeline Line Commented Event"), z.object({
  event: z.string().optional(),
  node_id: z.string().optional(),
  commit_id: z.string().optional(),
  comments: z.array(commitcommentSchema).optional(),
}).describe("Timeline Commit Commented Event"), z.object({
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
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Timeline Assigned Issue Event"), z.object({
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
}).describe("Timeline Unassigned Issue Event"), z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  state_reason: z.string().nullable().optional(),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("State Change Issue Event"), issuetypeaddedissueeventSchema, issuetyperemovedissueeventSchema, issuetypechangedissueeventSchema, subissueaddedissueeventSchema, subissueremovedissueeventSchema, parentissueaddedissueeventSchema, parentissueremovedissueeventSchema, blockedbyaddedissueeventSchema, blockedbyremovedissueeventSchema, blockingaddedissueeventSchema, blockingremovedissueeventSchema, z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
}).describe("Timeline Connected Event"), z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
}).describe("Timeline Disconnected Event")]).describe("Timeline Event"))

export const issuesListEventsForTimeline = pikkuSessionlessFunc({
  input: IssuesListEventsForTimelineInput,
  output: IssuesListEventsForTimelineOutput,
  errors: [NotFoundError],
  func: async ({ github }, data) => {
    return github.call("GET", "/repos/{owner}/{repo}/issues/{issue_number}/timeline", data) as any
  },
})
