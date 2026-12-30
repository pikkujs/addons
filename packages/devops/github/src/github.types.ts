import { z } from 'zod'

// Shared schemas from GitHub v3 REST API v1.1.4

export const codescanningrefSchema = z.string().describe("The full Git reference, formatted as `refs/heads/<branch name>`,\n`refs/pull/<number>/merge`, or `refs/pull/<number>/head`.")
export type codescanningref = z.infer<typeof codescanningrefSchema>

export const codescanninganalysistoolnameSchema = z.string().describe("The name of the tool used to generate the code scanning analysis.")
export type codescanninganalysistoolname = z.infer<typeof codescanninganalysistoolnameSchema>

export const codescanninganalysistoolguidSchema = z.string().nullable().describe("The GUID of the tool used to generate the code scanning analysis, if provided in the uploaded SARIF data.")
export type codescanninganalysistoolguid = z.infer<typeof codescanninganalysistoolguidSchema>

export const alertnumberSchema = z.number().int().describe("The security alert number.")
export type alertnumber = z.infer<typeof alertnumberSchema>

export const watcheventSchema = z.object({
  action: z.string(),
})
export type watchevent = z.infer<typeof watcheventSchema>

export const simpleuserSchema = z.object({
  name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  login: z.string(),
  id: z.number().int(),
  node_id: z.string(),
  avatar_url: z.string().url(),
  gravatar_id: z.string().nullable(),
  url: z.string().url(),
  html_url: z.string().url(),
  followers_url: z.string().url(),
  following_url: z.string(),
  gists_url: z.string(),
  starred_url: z.string(),
  subscriptions_url: z.string().url(),
  organizations_url: z.string().url(),
  repos_url: z.string().url(),
  events_url: z.string(),
  received_events_url: z.string().url(),
  type: z.string(),
  site_admin: z.boolean(),
  starred_at: z.string().optional(),
  user_view_type: z.string().optional(),
}).describe("A GitHub user.")
export type simpleuser = z.infer<typeof simpleuserSchema>

export const nullablesimpleuserSchema = z.object({
  name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  login: z.string(),
  id: z.number().int(),
  node_id: z.string(),
  avatar_url: z.string().url(),
  gravatar_id: z.string().nullable(),
  url: z.string().url(),
  html_url: z.string().url(),
  followers_url: z.string().url(),
  following_url: z.string(),
  gists_url: z.string(),
  starred_url: z.string(),
  subscriptions_url: z.string().url(),
  organizations_url: z.string().url(),
  repos_url: z.string().url(),
  events_url: z.string(),
  received_events_url: z.string().url(),
  type: z.string(),
  site_admin: z.boolean(),
  starred_at: z.string().optional(),
  user_view_type: z.string().optional(),
}).nullable().describe("A GitHub user.")
export type nullablesimpleuser = z.infer<typeof nullablesimpleuserSchema>

export const releaseassetSchema = z.object({
  url: z.string().url(),
  browser_download_url: z.string().url(),
  id: z.number().int(),
  node_id: z.string(),
  name: z.string().describe("The file name of the asset."),
  label: z.string().nullable(),
  state: z.enum(["uploaded", "open"]).describe("State of the release asset."),
  content_type: z.string(),
  size: z.number().int(),
  digest: z.string().nullable(),
  download_count: z.number().int(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  uploader: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
}).describe("Data related to a release.")
export type releaseasset = z.infer<typeof releaseassetSchema>

export const reactionrollupSchema = z.object({
  url: z.string().url(),
  total_count: z.number().int(),
  "+1": z.number().int(),
  "-1": z.number().int(),
  laugh: z.number().int(),
  confused: z.number().int(),
  heart: z.number().int(),
  hooray: z.number().int(),
  eyes: z.number().int(),
  rocket: z.number().int(),
})
export type reactionrollup = z.infer<typeof reactionrollupSchema>

export const releaseeventSchema = z.object({
  action: z.string(),
  release: z.object({
    url: z.string().url(),
    html_url: z.string().url(),
    assets_url: z.string().url(),
    upload_url: z.string(),
    tarball_url: z.string().url().nullable(),
    zipball_url: z.string().url().nullable(),
    id: z.number().int(),
    node_id: z.string(),
    tag_name: z.string().describe("The name of the tag."),
    target_commitish: z.string().describe("Specifies the commitish value that determines where the Git tag is created from."),
    name: z.string().nullable(),
    body: z.string().nullable().optional(),
    draft: z.boolean().describe("true to create a draft (unpublished) release, false to create a published one."),
    prerelease: z.boolean().describe("Whether to identify the release as a prerelease or a full release."),
    immutable: z.boolean().optional().describe("Whether or not the release is immutable."),
    created_at: z.string().datetime(),
    published_at: z.string().datetime().nullable(),
    updated_at: z.string().datetime().nullable().optional(),
    author: simpleuserSchema.describe("A GitHub user."),
    assets: z.array(releaseassetSchema),
    body_html: z.string().optional(),
    body_text: z.string().optional(),
    mentions_count: z.number().int().optional(),
    discussion_url: z.string().url().optional().describe("The URL of the release discussion."),
    reactions: reactionrollupSchema.optional(),
    is_short_description_html_truncated: z.boolean().optional(),
    short_description_html: z.string().optional(),
  }),
}).meta({ id: 'releaseevent' })
export type releaseevent = z.infer<typeof releaseeventSchema>

export const commitcommenteventSchema = z.object({
  action: z.string(),
  comment: z.object({
    html_url: z.string().url().optional(),
    url: z.string().url().optional(),
    id: z.number().int().optional(),
    node_id: z.string().optional(),
    body: z.string().optional(),
    path: z.string().nullable().optional(),
    position: z.number().int().nullable().optional(),
    line: z.number().int().nullable().optional(),
    commit_id: z.string().optional(),
    user: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
    created_at: z.string().datetime().optional(),
    updated_at: z.string().datetime().optional(),
    reactions: reactionrollupSchema.optional(),
  }),
})
export type commitcommentevent = z.infer<typeof commitcommenteventSchema>

export const pullrequestminimalSchema = z.object({
  id: z.number().int(),
  number: z.number().int(),
  url: z.string(),
  head: z.object({
    ref: z.string(),
    sha: z.string(),
    repo: z.object({
      id: z.number().int(),
      url: z.string(),
      name: z.string(),
    }),
  }),
  base: z.object({
    ref: z.string(),
    sha: z.string(),
    repo: z.object({
      id: z.number().int(),
      url: z.string(),
      name: z.string(),
    }),
  }),
})
export type pullrequestminimal = z.infer<typeof pullrequestminimalSchema>

export const pullrequestrevieweventSchema = z.object({
  action: z.string(),
  review: z.object({
    id: z.number().int().optional(),
    node_id: z.string().optional(),
    user: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
    body: z.string().optional(),
    commit_id: z.string().optional(),
    submitted_at: z.string().nullable().optional(),
    state: z.string().optional(),
    html_url: z.string().url().optional(),
    pull_request_url: z.string().url().optional(),
    _links: z.object({
      html: z.object({
        href: z.string(),
      }),
      pull_request: z.object({
        href: z.string(),
      }),
    }).optional(),
    updated_at: z.string().optional(),
  }),
  pull_request: pullrequestminimalSchema,
}).meta({ id: 'pullrequestreviewevent' })
export type pullrequestreviewevent = z.infer<typeof pullrequestrevieweventSchema>

export const pullrequestreviewcommenteventSchema = z.object({
  action: z.string(),
  pull_request: pullrequestminimalSchema,
  comment: z.object({
    id: z.number().int(),
    node_id: z.string(),
    url: z.string().url(),
    pull_request_review_id: z.number().int().nullable(),
    diff_hunk: z.string(),
    path: z.string(),
    position: z.number().int().nullable(),
    original_position: z.number().int(),
    subject_type: z.string().nullable().optional(),
    commit_id: z.string(),
    user: z.object({
      avatar_url: z.string().url().optional(),
      deleted: z.boolean().optional(),
      email: z.string().nullable().optional(),
      events_url: z.string().optional(),
      followers_url: z.string().url().optional(),
      following_url: z.string().optional(),
      gists_url: z.string().optional(),
      gravatar_id: z.string().optional(),
      html_url: z.string().url().optional(),
      id: z.number().int().optional(),
      login: z.string().optional(),
      name: z.string().optional(),
      node_id: z.string().optional(),
      organizations_url: z.string().url().optional(),
      received_events_url: z.string().url().optional(),
      repos_url: z.string().url().optional(),
      site_admin: z.boolean().optional(),
      starred_url: z.string().optional(),
      subscriptions_url: z.string().url().optional(),
      type: z.enum(["Bot", "User", "Organization"]).optional(),
      url: z.string().url().optional(),
      user_view_type: z.string().optional(),
    }).nullable(),
    body: z.string(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
    html_url: z.string().url(),
    pull_request_url: z.string().url(),
    _links: z.object({
      html: z.object({
        href: z.string(),
      }),
      pull_request: z.object({
        href: z.string(),
      }),
      self: z.object({
        href: z.string(),
      }),
    }),
    original_commit_id: z.string(),
    reactions: z.object({
      "+1": z.number().int().optional(),
      "-1": z.number().int().optional(),
      confused: z.number().int().optional(),
      eyes: z.number().int().optional(),
      heart: z.number().int().optional(),
      hooray: z.number().int().optional(),
      laugh: z.number().int().optional(),
      rocket: z.number().int().optional(),
      total_count: z.number().int().optional(),
      url: z.string().url().optional(),
    }),
    in_reply_to_id: z.number().int().optional(),
  }),
}).meta({ id: 'pullrequestreviewcommentevent' })
export type pullrequestreviewcommentevent = z.infer<typeof pullrequestreviewcommenteventSchema>

export const labelSchema = z.object({
  id: z.number().int().describe("Unique identifier for the label."),
  node_id: z.string(),
  url: z.string().url().describe("URL for the label"),
  name: z.string().describe("The name of the label."),
  description: z.string().nullable().describe("Optional description of the label, such as its purpose."),
  color: z.string().describe("6-character hex code, without the leading #, identifying the color"),
  default: z.boolean().describe("Whether this label comes by default in a new repository."),
  archived_at: z.string().datetime().nullable().describe("Timestamp indicating when the label was archived, or `null` if it has not been archived."),
  archived_by: simpleuserSchema.nullable().describe("The user who archived the label, or `null` if it has not been archived."),
}).describe("Color-coded labels help you categorize and filter your issues (just like labels in Gmail).")
export type label = z.infer<typeof labelSchema>

export const pullrequesteventSchema = z.object({
  action: z.string(),
  number: z.number().int(),
  pull_request: pullrequestminimalSchema,
  assignee: simpleuserSchema.optional().describe("A GitHub user."),
  assignees: z.array(simpleuserSchema).optional(),
  label: labelSchema.optional().describe("Color-coded labels help you categorize and filter your issues (just like labels in Gmail)."),
  labels: z.array(labelSchema).optional(),
}).meta({ id: 'pullrequestevent' })
export type pullrequestevent = z.infer<typeof pullrequesteventSchema>

export const pusheventSchema = z.object({
  repository_id: z.number().int(),
  push_id: z.number().int(),
  ref: z.string(),
  head: z.string(),
  before: z.string(),
})
export type pushevent = z.infer<typeof pusheventSchema>

export const publiceventSchema = z.record(z.string(), z.json())
export type publicevent = z.infer<typeof publiceventSchema>

export const membereventSchema = z.object({
  action: z.string(),
  member: simpleuserSchema.describe("A GitHub user."),
})
export type memberevent = z.infer<typeof membereventSchema>

export const gollumeventSchema = z.object({
  pages: z.array(z.object({
    page_name: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    action: z.string().optional(),
    sha: z.string().optional(),
    html_url: z.string().optional(),
  })),
})
export type gollumevent = z.infer<typeof gollumeventSchema>

export const nullablelicensesimpleSchema = z.object({
  key: z.string(),
  name: z.string(),
  url: z.string().url().nullable(),
  spdx_id: z.string().nullable(),
  node_id: z.string(),
  html_url: z.string().url().optional(),
}).nullable().describe("License Simple")
export type nullablelicensesimple = z.infer<typeof nullablelicensesimpleSchema>

export const forkeventSchema = z.object({
  action: z.string(),
  forkee: z.object({
    id: z.number().int().optional(),
    node_id: z.string().optional(),
    name: z.string().optional(),
    full_name: z.string().optional(),
    private: z.boolean().optional(),
    owner: simpleuserSchema.optional().describe("A GitHub user."),
    html_url: z.string().optional(),
    description: z.string().nullable().optional(),
    fork: z.boolean().optional(),
    url: z.string().optional(),
    forks_url: z.string().optional(),
    keys_url: z.string().optional(),
    collaborators_url: z.string().optional(),
    teams_url: z.string().optional(),
    hooks_url: z.string().optional(),
    issue_events_url: z.string().optional(),
    events_url: z.string().optional(),
    assignees_url: z.string().optional(),
    branches_url: z.string().optional(),
    tags_url: z.string().optional(),
    blobs_url: z.string().optional(),
    git_tags_url: z.string().optional(),
    git_refs_url: z.string().optional(),
    trees_url: z.string().optional(),
    statuses_url: z.string().optional(),
    languages_url: z.string().optional(),
    stargazers_url: z.string().optional(),
    contributors_url: z.string().optional(),
    subscribers_url: z.string().optional(),
    subscription_url: z.string().optional(),
    commits_url: z.string().optional(),
    git_commits_url: z.string().optional(),
    comments_url: z.string().optional(),
    issue_comment_url: z.string().optional(),
    contents_url: z.string().optional(),
    compare_url: z.string().optional(),
    merges_url: z.string().optional(),
    archive_url: z.string().optional(),
    downloads_url: z.string().optional(),
    issues_url: z.string().optional(),
    pulls_url: z.string().optional(),
    milestones_url: z.string().optional(),
    notifications_url: z.string().optional(),
    labels_url: z.string().optional(),
    releases_url: z.string().optional(),
    deployments_url: z.string().optional(),
    created_at: z.string().datetime().nullable().optional(),
    updated_at: z.string().datetime().nullable().optional(),
    pushed_at: z.string().datetime().nullable().optional(),
    git_url: z.string().optional(),
    ssh_url: z.string().optional(),
    clone_url: z.string().optional(),
    svn_url: z.string().optional(),
    homepage: z.string().nullable().optional(),
    size: z.number().int().optional(),
    stargazers_count: z.number().int().optional(),
    watchers_count: z.number().int().optional(),
    language: z.string().nullable().optional(),
    has_issues: z.boolean().optional(),
    has_projects: z.boolean().optional(),
    has_downloads: z.boolean().optional(),
    has_wiki: z.boolean().optional(),
    has_pages: z.boolean().optional(),
    has_discussions: z.boolean().optional(),
    has_pull_requests: z.boolean().optional(),
    pull_request_creation_policy: z.enum(["all", "collaborators_only"]).optional().describe("The policy controlling who can create pull requests: all or collaborators_only."),
    forks_count: z.number().int().optional(),
    mirror_url: z.string().nullable().optional(),
    archived: z.boolean().optional(),
    disabled: z.boolean().optional(),
    open_issues_count: z.number().int().optional(),
    license: nullablelicensesimpleSchema.nullable().optional().describe("License Simple"),
    allow_forking: z.boolean().optional(),
    is_template: z.boolean().optional(),
    web_commit_signoff_required: z.boolean().optional(),
    topics: z.array(z.string()).optional(),
    visibility: z.string().optional(),
    forks: z.number().int().optional(),
    open_issues: z.number().int().optional(),
    watchers: z.number().int().optional(),
    default_branch: z.string().optional(),
    public: z.boolean().optional(),
  }),
}).meta({ id: 'forkevent' })
export type forkevent = z.infer<typeof forkeventSchema>

export const nullablemilestoneSchema = z.object({
  url: z.string().url(),
  html_url: z.string().url(),
  labels_url: z.string().url(),
  id: z.number().int(),
  node_id: z.string(),
  number: z.number().int().describe("The number of the milestone."),
  state: z.enum(["open", "closed"]).default("open").describe("The state of the milestone."),
  title: z.string().describe("The title of the milestone."),
  description: z.string().nullable(),
  creator: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  open_issues: z.number().int(),
  closed_issues: z.number().int(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  closed_at: z.string().datetime().nullable(),
  due_on: z.string().datetime().nullable(),
}).nullable().describe("A collection of related issues and pull requests.")
export type nullablemilestone = z.infer<typeof nullablemilestoneSchema>

export const issuetypeSchema = z.object({
  id: z.number().int().describe("The unique identifier of the issue type."),
  node_id: z.string().describe("The node identifier of the issue type."),
  name: z.string().describe("The name of the issue type."),
  description: z.string().nullable().describe("The description of the issue type."),
  color: z.enum(["gray", "blue", "green", "yellow", "orange", "red", "pink", "purple"]).nullable().optional().describe("The color of the issue type."),
  created_at: z.string().datetime().optional().describe("The time the issue type created."),
  updated_at: z.string().datetime().optional().describe("The time the issue type last updated."),
  is_enabled: z.boolean().optional().describe("The enabled state of the issue type."),
}).nullable().describe("The type assigned to the issue. This is only present for issues in repositories where issue types are supported.")
export type issuetype = z.infer<typeof issuetypeSchema>

export const repositorySchema = z.object({
  id: z.number().int().describe("Unique identifier of the repository"),
  node_id: z.string(),
  name: z.string().describe("The name of the repository."),
  full_name: z.string(),
  license: nullablelicensesimpleSchema.nullable().describe("License Simple"),
  forks: z.number().int(),
  permissions: z.object({
    admin: z.boolean(),
    pull: z.boolean(),
    triage: z.boolean().optional(),
    push: z.boolean(),
    maintain: z.boolean().optional(),
  }).optional(),
  owner: simpleuserSchema.describe("A GitHub user."),
  private: z.boolean().default(false).describe("Whether the repository is private or public."),
  html_url: z.string().url(),
  description: z.string().nullable(),
  fork: z.boolean(),
  url: z.string().url(),
  archive_url: z.string(),
  assignees_url: z.string(),
  blobs_url: z.string(),
  branches_url: z.string(),
  collaborators_url: z.string(),
  comments_url: z.string(),
  commits_url: z.string(),
  compare_url: z.string(),
  contents_url: z.string(),
  contributors_url: z.string().url(),
  deployments_url: z.string().url(),
  downloads_url: z.string().url(),
  events_url: z.string().url(),
  forks_url: z.string().url(),
  git_commits_url: z.string(),
  git_refs_url: z.string(),
  git_tags_url: z.string(),
  git_url: z.string(),
  issue_comment_url: z.string(),
  issue_events_url: z.string(),
  issues_url: z.string(),
  keys_url: z.string(),
  labels_url: z.string(),
  languages_url: z.string().url(),
  merges_url: z.string().url(),
  milestones_url: z.string(),
  notifications_url: z.string(),
  pulls_url: z.string(),
  releases_url: z.string(),
  ssh_url: z.string(),
  stargazers_url: z.string().url(),
  statuses_url: z.string(),
  subscribers_url: z.string().url(),
  subscription_url: z.string().url(),
  tags_url: z.string().url(),
  teams_url: z.string().url(),
  trees_url: z.string(),
  clone_url: z.string(),
  mirror_url: z.string().url().nullable(),
  hooks_url: z.string().url(),
  svn_url: z.string().url(),
  homepage: z.string().url().nullable(),
  language: z.string().nullable(),
  forks_count: z.number().int(),
  stargazers_count: z.number().int(),
  watchers_count: z.number().int(),
  size: z.number().int().describe("The size of the repository, in kilobytes. Size is calculated hourly. When a repository is initially created, the size is 0."),
  default_branch: z.string().describe("The default branch of the repository."),
  open_issues_count: z.number().int(),
  is_template: z.boolean().optional().default(false).describe("Whether this repository acts as a template that can be used to generate new repositories."),
  topics: z.array(z.string()).optional(),
  has_issues: z.boolean().default(true).describe("Whether issues are enabled."),
  has_projects: z.boolean().default(true).describe("Whether projects are enabled."),
  has_wiki: z.boolean().default(true).describe("Whether the wiki is enabled."),
  has_pages: z.boolean(),
  has_downloads: z.boolean().default(true).describe("Whether downloads are enabled."),
  has_discussions: z.boolean().optional().default(false).describe("Whether discussions are enabled."),
  has_pull_requests: z.boolean().optional().default(true).describe("Whether pull requests are enabled."),
  pull_request_creation_policy: z.enum(["all", "collaborators_only"]).optional().describe("The policy controlling who can create pull requests: all or collaborators_only."),
  archived: z.boolean().default(false).describe("Whether the repository is archived."),
  disabled: z.boolean().describe("Returns whether or not this repository disabled."),
  visibility: z.string().optional().default("public").describe("The repository visibility: public, private, or internal."),
  pushed_at: z.string().datetime().nullable(),
  created_at: z.string().datetime().nullable(),
  updated_at: z.string().datetime().nullable(),
  allow_rebase_merge: z.boolean().optional().default(true).describe("Whether to allow rebase merges for pull requests."),
  temp_clone_token: z.string().optional().describe("When present and non-empty, a temporary credential for read-only Git access to this repository.\nIt expires five minutes after generation and cannot be used to push changes.\nTreat this value as sensitive and avoid recording it in logs."),
  allow_squash_merge: z.boolean().optional().default(true).describe("Whether to allow squash merges for pull requests."),
  allow_auto_merge: z.boolean().optional().default(false).describe("Whether to allow Auto-merge to be used on pull requests."),
  delete_branch_on_merge: z.boolean().optional().default(false).describe("Whether to delete head branches when pull requests are merged"),
  allow_update_branch: z.boolean().optional().default(false).describe("Whether or not a pull request head branch that is behind its base branch can always be updated even if it is not required to be up to date before merging."),
  use_squash_pr_title_as_default: z.boolean().optional().default(false).describe("Whether a squash merge commit can use the pull request title as default. **This property is closing down. Please use `squash_merge_commit_title` instead."),
  squash_merge_commit_title: z.enum(["PR_TITLE", "COMMIT_OR_PR_TITLE"]).optional().describe("The default value for a squash merge commit title:\n\n- `PR_TITLE` - default to the pull request's title.\n- `COMMIT_OR_PR_TITLE` - default to the commit's title (if only one commit) or the pull request's title (when more than one commit)."),
  squash_merge_commit_message: z.enum(["PR_BODY", "COMMIT_MESSAGES", "BLANK"]).optional().describe("The default value for a squash merge commit message:\n\n- `PR_BODY` - default to the pull request's body.\n- `COMMIT_MESSAGES` - default to the branch's commit messages.\n- `BLANK` - default to a blank commit message."),
  merge_commit_title: z.enum(["PR_TITLE", "MERGE_MESSAGE"]).optional().describe("The default value for a merge commit title.\n\n- `PR_TITLE` - default to the pull request's title.\n- `MERGE_MESSAGE` - default to the classic title for a merge message (e.g., Merge pull request #123 from branch-name)."),
  merge_commit_message: z.enum(["PR_BODY", "PR_TITLE", "BLANK"]).optional().describe("The default value for a merge commit message.\n\n- `PR_TITLE` - default to the pull request's title.\n- `PR_BODY` - default to the pull request's body.\n- `BLANK` - default to a blank commit message."),
  allow_merge_commit: z.boolean().optional().default(true).describe("Whether to allow merge commits for pull requests."),
  allow_forking: z.boolean().optional().describe("Whether to allow forking this repo"),
  web_commit_signoff_required: z.boolean().optional().default(false).describe("Whether to require contributors to sign off on web-based commits"),
  open_issues: z.number().int(),
  watchers: z.number().int(),
  master_branch: z.string().optional(),
  starred_at: z.string().optional(),
  anonymous_access_enabled: z.boolean().optional().describe("Whether anonymous git access is enabled for this repository"),
  code_search_index_status: z.object({
    lexical_search_ok: z.boolean().optional(),
    lexical_commit_sha: z.string().optional(),
  }).optional().describe("The status of the code search index for this repository"),
}).describe("A repository on GitHub.").meta({ id: 'repository' })
export type repository = z.infer<typeof repositorySchema>

export const enterpriseSchema = z.object({
  description: z.string().nullable().optional().describe("A short description of the enterprise."),
  html_url: z.string().url(),
  website_url: z.string().url().nullable().optional().describe("The enterprise's website URL."),
  id: z.number().int().describe("Unique identifier of the enterprise"),
  node_id: z.string(),
  name: z.string().describe("The name of the enterprise."),
  slug: z.string().describe("The slug url identifier for the enterprise."),
  created_at: z.string().datetime().nullable(),
  updated_at: z.string().datetime().nullable(),
  avatar_url: z.string().url(),
}).describe("An enterprise on GitHub.")
export type enterprise = z.infer<typeof enterpriseSchema>

export const nullableintegrationSchema = z.object({
  id: z.number().int().describe("Unique identifier of the GitHub app"),
  slug: z.string().optional().describe("The slug name of the GitHub app"),
  node_id: z.string(),
  client_id: z.string().optional(),
  owner: z.union([simpleuserSchema, enterpriseSchema]),
  name: z.string().describe("The name of the GitHub app"),
  description: z.string().nullable(),
  external_url: z.string().url(),
  html_url: z.string().url(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  permissions: z.object({
    issues: z.string().optional(),
    checks: z.string().optional(),
    metadata: z.string().optional(),
    contents: z.string().optional(),
    deployments: z.string().optional(),
  }).describe("The set of permissions for the GitHub app"),
  events: z.array(z.string()).describe("The list of events for the GitHub app. Note that the `installation_target`, `security_advisory`, and `meta` events are not included because they are global events and not specific to an installation."),
  installations_count: z.number().int().optional().describe("The number of installations associated with the GitHub app. Only returned when the integration is requesting details about itself."),
}).nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub.")
export type nullableintegration = z.infer<typeof nullableintegrationSchema>

export const authorassociationSchema = z.enum(["COLLABORATOR", "CONTRIBUTOR", "FIRST_TIMER", "FIRST_TIME_CONTRIBUTOR", "MANNEQUIN", "MEMBER", "NONE", "OWNER"]).describe("How the author is associated with the repository.")
export type authorassociation = z.infer<typeof authorassociationSchema>

export const subissuessummarySchema = z.object({
  total: z.number().int(),
  completed: z.number().int(),
  percent_completed: z.number().int(),
})
export type subissuessummary = z.infer<typeof subissuessummarySchema>

export const nullablepinnedissuecommentSchema = z.object({
  pinned_at: z.string().datetime(),
  pinned_by: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
}).nullable().describe("Context around who pinned an issue comment and when it was pinned.")
export type nullablepinnedissuecomment = z.infer<typeof nullablepinnedissuecommentSchema>

export const nullableissuecommentminimizedSchema = z.object({
  reason: z.string().nullable().describe("The reason the comment was minimized."),
}).nullable().describe("Details about why an issue comment was minimized.")
export type nullableissuecommentminimized = z.infer<typeof nullableissuecommentminimizedSchema>

export const nullableissuecommentSchema = z.object({
  id: z.number().int().describe("Unique identifier of the issue comment"),
  node_id: z.string(),
  url: z.string().url().describe("URL for the issue comment"),
  body: z.string().optional().describe("Contents of the issue comment"),
  body_text: z.string().optional(),
  body_html: z.string().optional(),
  html_url: z.string().url(),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  issue_url: z.string().url(),
  author_association: authorassociationSchema.optional().describe("How the author is associated with the repository."),
  performed_via_github_app: nullableintegrationSchema.nullable().optional().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  reactions: reactionrollupSchema.optional(),
  pin: nullablepinnedissuecommentSchema.nullable().optional().describe("Context around who pinned an issue comment and when it was pinned."),
  minimized: nullableissuecommentminimizedSchema.nullable().optional().describe("Details about why an issue comment was minimized."),
}).nullable().describe("Comments provide a way for people to collaborate on an issue.").meta({ id: 'nullableissuecomment' })
export type nullableissuecomment = z.infer<typeof nullableissuecommentSchema>

export const issuedependenciessummarySchema = z.object({
  blocked_by: z.number().int(),
  blocking: z.number().int(),
  total_blocked_by: z.number().int(),
  total_blocking: z.number().int(),
})
export type issuedependenciessummary = z.infer<typeof issuedependenciessummarySchema>

export const issuefieldvalueSchema = z.object({
  issue_field_id: z.number().int().describe("Unique identifier for the issue field."),
  issue_field_name: z.string().optional().describe("The human-readable name of the issue field."),
  node_id: z.string(),
  data_type: z.enum(["text", "single_select", "multi_select", "number", "date"]).describe("The data type of the issue field"),
  value: z.union([z.string(), z.number(), z.number().int()]).nullable().describe("The value of the issue field"),
  single_select_option: z.object({
    id: z.number().int().describe("Unique identifier for the option."),
    name: z.string().describe("The name of the option"),
    color: z.string().describe("The color of the option"),
  }).nullable().optional().describe("Details about the selected option (only present for single_select fields)"),
  multi_select_options: z.array(z.object({
    id: z.number().int().describe("Unique identifier for the option."),
    name: z.string().describe("The name of the option"),
    color: z.string().describe("The color of the option"),
  })).nullable().optional().describe("Details about the selected options"),
}).describe("A value assigned to an issue field")
export type issuefieldvalue = z.infer<typeof issuefieldvalueSchema>

export const issueSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string().url().describe("URL for the issue"),
  repository_url: z.string().url(),
  labels_url: z.string(),
  comments_url: z.string().url(),
  events_url: z.string().url(),
  html_url: z.string().url(),
  number: z.number().int().describe("Number uniquely identifying the issue within its repository"),
  state: z.string().describe("State of the issue; either 'open' or 'closed'"),
  status: z.object({
    id: z.number().int().describe("The stable identifier of the planning status."),
    name: z.string().describe("The display name of the planning status, which may change in the future."),
    category: z.string().describe("A stable identifier for the category, such as `backlog`, `planned`, `started`, `completed`, `not_planned` or `duplicate`. Clients should expect new keys to be added."),
  }).nullable().optional().describe("The status of the issue, or `null` if it has none. Issue statuses are in public preview and subject to change."),
  state_reason: z.enum(["completed", "reopened", "not_planned", "duplicate"]).nullable().optional().describe("The reason for the current state"),
  title: z.string().describe("Title of the issue"),
  body: z.string().nullable().optional().describe("Contents of the issue"),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  labels: z.array(z.union([z.string(), z.object({
    id: z.number().int().optional(),
    node_id: z.string().optional(),
    url: z.string().url().optional(),
    name: z.string().optional(),
    description: z.string().nullable().optional(),
    color: z.string().nullable().optional(),
    default: z.boolean().optional(),
    archived_by: simpleuserSchema.nullable().optional().describe("The user who archived the label, or `null` if it has not been archived."),
  })])).describe("Labels to associate with this issue; pass one or more label names to replace the set of labels on this issue; send an empty array to clear all labels from the issue; note that the labels are silently dropped for users without push access to the repository"),
  assignee: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  assignees: z.array(simpleuserSchema).optional(),
  milestone: nullablemilestoneSchema.nullable().describe("A collection of related issues and pull requests."),
  locked: z.boolean(),
  active_lock_reason: z.string().nullable().optional(),
  comments: z.number().int(),
  pull_request: z.object({
    merged_at: z.string().datetime().nullable().optional(),
    diff_url: z.string().url().nullable(),
    html_url: z.string().url().nullable(),
    patch_url: z.string().url().nullable(),
    url: z.string().url().nullable(),
  }).optional(),
  closed_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  draft: z.boolean().optional(),
  closed_by: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  body_html: z.string().optional(),
  body_text: z.string().optional(),
  timeline_url: z.string().url().optional(),
  type: issuetypeSchema.nullable().optional().describe("The type assigned to the issue. This is only present for issues in repositories where issue types are supported."),
  repository: repositorySchema.optional().describe("A repository on GitHub."),
  performed_via_github_app: nullableintegrationSchema.nullable().optional().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  author_association: authorassociationSchema.optional().describe("How the author is associated with the repository."),
  reactions: reactionrollupSchema.optional(),
  sub_issues_summary: subissuessummarySchema.optional(),
  parent_issue_url: z.string().url().nullable().optional().describe("URL to get the parent issue of this issue, if it is a sub-issue"),
  pinned_comment: nullableissuecommentSchema.nullable().optional().describe("Comments provide a way for people to collaborate on an issue."),
  issue_dependencies_summary: issuedependenciessummarySchema.optional(),
  issue_field_values: z.array(issuefieldvalueSchema).optional(),
}).describe("Issues are a great way to keep track of tasks, enhancements, and bugs for your projects.").meta({ id: 'issue' })
export type issue = z.infer<typeof issueSchema>

export const issuecommentSchema = z.object({
  id: z.number().int().describe("Unique identifier of the issue comment"),
  node_id: z.string(),
  url: z.string().url().describe("URL for the issue comment"),
  body: z.string().optional().describe("Contents of the issue comment"),
  body_text: z.string().optional(),
  body_html: z.string().optional(),
  html_url: z.string().url(),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  issue_url: z.string().url(),
  author_association: authorassociationSchema.optional().describe("How the author is associated with the repository."),
  performed_via_github_app: nullableintegrationSchema.nullable().optional().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  reactions: reactionrollupSchema.optional(),
  pin: nullablepinnedissuecommentSchema.nullable().optional().describe("Context around who pinned an issue comment and when it was pinned."),
  minimized: nullableissuecommentminimizedSchema.nullable().optional().describe("Details about why an issue comment was minimized."),
}).describe("Comments provide a way for people to collaborate on an issue.").meta({ id: 'issuecomment' })
export type issuecomment = z.infer<typeof issuecommentSchema>

export const issuecommenteventSchema = z.object({
  action: z.string(),
  issue: issueSchema.describe("Issues are a great way to keep track of tasks, enhancements, and bugs for your projects."),
  comment: issuecommentSchema.describe("Comments provide a way for people to collaborate on an issue."),
}).meta({ id: 'issuecommentevent' })
export type issuecommentevent = z.infer<typeof issuecommenteventSchema>

export const issueseventSchema = z.object({
  action: z.string(),
  issue: issueSchema.describe("Issues are a great way to keep track of tasks, enhancements, and bugs for your projects."),
  assignee: simpleuserSchema.optional().describe("A GitHub user."),
  assignees: z.array(simpleuserSchema).optional(),
  label: labelSchema.optional().describe("Color-coded labels help you categorize and filter your issues (just like labels in Gmail)."),
  labels: z.array(labelSchema).optional(),
}).meta({ id: 'issuesevent' })
export type issuesevent = z.infer<typeof issueseventSchema>

export const discussionSchema = z.object({
  active_lock_reason: z.string().nullable(),
  answer_chosen_at: z.string().nullable(),
  answer_chosen_by: z.object({
    avatar_url: z.string().url().optional(),
    deleted: z.boolean().optional(),
    email: z.string().nullable().optional(),
    events_url: z.string().optional(),
    followers_url: z.string().url().optional(),
    following_url: z.string().optional(),
    gists_url: z.string().optional(),
    gravatar_id: z.string().optional(),
    html_url: z.string().url().optional(),
    id: z.number().int(),
    login: z.string(),
    name: z.string().optional(),
    node_id: z.string().optional(),
    organizations_url: z.string().url().optional(),
    received_events_url: z.string().url().optional(),
    repos_url: z.string().url().optional(),
    site_admin: z.boolean().optional(),
    starred_url: z.string().optional(),
    subscriptions_url: z.string().url().optional(),
    type: z.enum(["Bot", "User", "Organization"]).optional(),
    url: z.string().url().optional(),
    user_view_type: z.string().optional(),
  }).nullable(),
  answer_html_url: z.string().nullable(),
  author_association: z.enum(["COLLABORATOR", "CONTRIBUTOR", "FIRST_TIMER", "FIRST_TIME_CONTRIBUTOR", "MANNEQUIN", "MEMBER", "NONE", "OWNER"]).optional().describe("How the author is associated with the repository."),
  body: z.string(),
  category: z.object({
    created_at: z.string().datetime(),
    description: z.string(),
    emoji: z.string(),
    id: z.number().int(),
    is_answerable: z.boolean(),
    name: z.string(),
    node_id: z.string().optional(),
    repository_id: z.number().int(),
    slug: z.string(),
    updated_at: z.string(),
  }),
  comments: z.number().int(),
  created_at: z.string().datetime(),
  html_url: z.string(),
  id: z.number().int(),
  locked: z.boolean(),
  node_id: z.string(),
  number: z.number().int(),
  reactions: z.object({
    "+1": z.number().int(),
    "-1": z.number().int(),
    confused: z.number().int(),
    eyes: z.number().int(),
    heart: z.number().int(),
    hooray: z.number().int(),
    laugh: z.number().int(),
    rocket: z.number().int(),
    total_count: z.number().int(),
    url: z.string().url(),
  }).optional(),
  repository_url: z.string(),
  state: z.enum(["open", "closed", "locked", "converting", "transferring"]).describe("The current state of the discussion.\n`converting` means that the discussion is being converted from an issue.\n`transferring` means that the discussion is being transferred from another repository."),
  state_reason: z.enum(["resolved", "outdated", "duplicate", "reopened"]).nullable().describe("The reason for the current state"),
  timeline_url: z.string().optional(),
  title: z.string(),
  updated_at: z.string().datetime(),
  user: z.object({
    avatar_url: z.string().url().optional(),
    deleted: z.boolean().optional(),
    email: z.string().nullable().optional(),
    events_url: z.string().optional(),
    followers_url: z.string().url().optional(),
    following_url: z.string().optional(),
    gists_url: z.string().optional(),
    gravatar_id: z.string().optional(),
    html_url: z.string().url().optional(),
    id: z.number().int(),
    login: z.string(),
    name: z.string().optional(),
    node_id: z.string().optional(),
    organizations_url: z.string().url().optional(),
    received_events_url: z.string().url().optional(),
    repos_url: z.string().url().optional(),
    site_admin: z.boolean().optional(),
    starred_url: z.string().optional(),
    subscriptions_url: z.string().url().optional(),
    type: z.enum(["Bot", "User", "Organization"]).optional(),
    url: z.string().url().optional(),
    user_view_type: z.string().optional(),
  }).nullable(),
  labels: z.array(labelSchema).optional(),
}).describe("A Discussion in a repository.").meta({ id: 'discussion' })
export type discussion = z.infer<typeof discussionSchema>

export const discussioneventSchema = z.object({
  action: z.string(),
  discussion: discussionSchema.describe("A Discussion in a repository."),
}).meta({ id: 'discussionevent' })
export type discussionevent = z.infer<typeof discussioneventSchema>

export const deleteeventSchema = z.object({
  ref: z.string(),
  ref_type: z.string(),
  full_ref: z.string(),
  pusher_type: z.string(),
})
export type deleteevent = z.infer<typeof deleteeventSchema>

export const createeventSchema = z.object({
  ref: z.string(),
  ref_type: z.string(),
  full_ref: z.string(),
  master_branch: z.string(),
  description: z.string().nullable().optional(),
  pusher_type: z.string(),
})
export type createevent = z.infer<typeof createeventSchema>

export const teamsimpleSchema = z.object({
  id: z.number().int().describe("Unique identifier of the team"),
  node_id: z.string(),
  url: z.string().url().describe("URL for the team"),
  members_url: z.string(),
  name: z.string().describe("Name of the team"),
  description: z.string().nullable().describe("Description of the team"),
  permission: z.string().describe("Permission that the team will have for its repositories"),
  privacy: z.string().optional().describe("The level of privacy this team should have"),
  notification_setting: z.string().optional().describe("The notification setting the team has set"),
  html_url: z.string().url(),
  repositories_url: z.string().url(),
  slug: z.string(),
  ldap_dn: z.string().optional().describe("Distinguished Name (DN) that team maps to within LDAP environment"),
  type: z.enum(["enterprise", "organization"]).describe("The ownership type of the team"),
  organization_id: z.number().int().optional().describe("Unique identifier of the organization to which this team belongs"),
  enterprise_id: z.number().int().optional().describe("Unique identifier of the enterprise to which this team belongs"),
}).describe("Groups of organization members that gives permissions on specified repositories.")
export type teamsimple = z.infer<typeof teamsimpleSchema>

export const linkSchema = z.object({
  href: z.string(),
}).describe("Hypermedia Link")
export type link = z.infer<typeof linkSchema>

export const automergeSchema = z.object({
  enabled_by: simpleuserSchema.describe("A GitHub user."),
  merge_method: z.enum(["merge", "squash", "rebase"]).describe("The merge method to use."),
  commit_title: z.string().describe("Title for the merge commit message."),
  commit_message: z.string().describe("Commit message for the merge commit."),
}).nullable().describe("The status of auto merging a pull request.")
export type automerge = z.infer<typeof automergeSchema>

export const pullrequeststackSchema = z.object({
  base: z.object({
    ref: z.string().describe("The base ref of the stack this pull request belongs to."),
    sha: z.string().describe("The base SHA of the stack this pull request belongs to."),
  }),
  size: z.number().int().optional().describe("The total number of pull requests in the stack."),
  position: z.number().int().optional().describe("The one-based position of this pull request within the stack, where 1 is the bottom of the stack."),
  id: z.number().int().optional().describe("The ID of the stack that this pull request belongs to."),
  number: z.number().int().optional().describe("The number of the stack that this pull request belongs to."),
}).nullable().describe("The stack information associated with a pull request.")
export type pullrequeststack = z.infer<typeof pullrequeststackSchema>

export const pullrequestSchema = z.object({
  url: z.string().url(),
  id: z.number().int(),
  node_id: z.string(),
  html_url: z.string().url(),
  diff_url: z.string().url(),
  patch_url: z.string().url(),
  issue_url: z.string().url(),
  commits_url: z.string().url(),
  review_comments_url: z.string().url(),
  review_comment_url: z.string(),
  comments_url: z.string().url(),
  statuses_url: z.string().url(),
  number: z.number().int().describe("Number uniquely identifying the pull request within its repository."),
  state: z.enum(["open", "closed"]).describe("State of this Pull Request. Either `open` or `closed`."),
  locked: z.boolean(),
  title: z.string().describe("The title of the pull request."),
  user: simpleuserSchema.describe("A GitHub user."),
  body: z.string().nullable(),
  labels: z.array(z.object({
    id: z.number().int(),
    node_id: z.string(),
    url: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    color: z.string(),
    default: z.boolean(),
    archived_by: simpleuserSchema.nullable().describe("The user who archived the label, or `null` if it has not been archived."),
  })),
  milestone: nullablemilestoneSchema.nullable().describe("A collection of related issues and pull requests."),
  active_lock_reason: z.string().nullable().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  closed_at: z.string().datetime().nullable(),
  merged_at: z.string().datetime().nullable(),
  merge_commit_sha: z.string().nullable(),
  assignee: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  assignees: z.array(simpleuserSchema).optional(),
  requested_reviewers: z.array(simpleuserSchema).optional(),
  requested_teams: z.array(teamsimpleSchema).optional(),
  head: z.object({
    label: z.string(),
    ref: z.string(),
    repo: repositorySchema.describe("A repository on GitHub."),
    sha: z.string(),
    user: simpleuserSchema.describe("A GitHub user."),
  }),
  base: z.object({
    label: z.string(),
    ref: z.string(),
    repo: repositorySchema.describe("A repository on GitHub."),
    sha: z.string(),
    user: simpleuserSchema.describe("A GitHub user."),
  }),
  _links: z.object({
    comments: linkSchema.describe("Hypermedia Link"),
    commits: linkSchema.describe("Hypermedia Link"),
    statuses: linkSchema.describe("Hypermedia Link"),
    html: linkSchema.describe("Hypermedia Link"),
    issue: linkSchema.describe("Hypermedia Link"),
    review_comments: linkSchema.describe("Hypermedia Link"),
    review_comment: linkSchema.describe("Hypermedia Link"),
    self: linkSchema.describe("Hypermedia Link"),
  }),
  author_association: authorassociationSchema.describe("How the author is associated with the repository."),
  auto_merge: automergeSchema.nullable().describe("The status of auto merging a pull request."),
  stack: pullrequeststackSchema.nullable().optional().describe("The stack information associated with a pull request."),
  draft: z.boolean().optional().describe("Indicates whether or not the pull request is a draft."),
  merged: z.boolean(),
  mergeable: z.boolean().nullable(),
  rebaseable: z.boolean().nullable().optional(),
  mergeable_state: z.string(),
  merged_by: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  comments: z.number().int(),
  review_comments: z.number().int(),
  maintainer_can_modify: z.boolean().describe("Indicates whether maintainers can modify the pull request."),
  commits: z.number().int(),
  additions: z.number().int(),
  deletions: z.number().int(),
  changed_files: z.number().int(),
}).describe("Pull requests let you tell others about changes you've pushed to a repository on GitHub. Once a pull request is sent, interested parties can review the set of changes, discuss potential modifications, and even push follow-up commits if necessary.").meta({ id: 'pullrequest' })
export type pullrequest = z.infer<typeof pullrequestSchema>

export const pullrequestreviewcommentSchema = z.object({
  is_copilot_code_review: z.boolean().optional().describe("Whether this comment was produced by Copilot code review. Not returned for issue timeline events."),
  copilot_code_review_severity: z.union([z.literal("low"), z.literal("medium"), z.literal("high"), z.literal(null)]).nullable().optional().describe("The Copilot code review severity of this comment, or null if unavailable."),
  copilot_code_review_sources: z.array(z.object({
    kind: z.enum(["SKILL", "MCP", "CUSTOM_INSTRUCTIONS", "CUSTOM_AGENT"]).describe("The kind of contributing source."),
    name: z.string().describe("The reported source name, or \"custom instructions\" for CUSTOM_INSTRUCTIONS. Copilot Dreaming's reviewer agent and checks skill are reported as one SKILL source named \"Copilot dreaming\"."),
    path: z.string().optional().describe("The validated repository-relative source path, if available. Commit OIDs are not exposed."),
    contributor_id: z.string().optional().describe("The opaque identifier for a contributing custom agent. Agents with the same display name can have different identifiers."),
    scope: z.enum(["REPOSITORY", "ORGANIZATION", "ENTERPRISE", "PLUGIN"]).optional().describe("Where the custom agent comes from, if known."),
    plugin_name: z.string().optional().describe("The display name of the plugin that supplied the custom agent, if known."),
  })).max(16).optional().describe("Sources reported as contributing to this comment; may be incomplete. Not returned for issue timeline events."),
  url: z.string().describe("URL for the pull request review comment"),
  pull_request_review_id: z.number().int().nullable().describe("The ID of the pull request review to which the comment belongs."),
  id: z.number().int().describe("The ID of the pull request review comment."),
  node_id: z.string().describe("The node ID of the pull request review comment."),
  diff_hunk: z.string().describe("The diff of the line that the comment refers to."),
  path: z.string().describe("The relative path of the file to which the comment applies."),
  position: z.number().int().optional().describe("The line index in the diff to which the comment applies. This field is closing down; use `line` instead."),
  original_position: z.number().int().optional().describe("The index of the original line in the diff to which the comment applies. This field is closing down; use `original_line` instead."),
  commit_id: z.string().describe("The SHA of the commit to which the comment applies."),
  original_commit_id: z.string().describe("The SHA of the original commit to which the comment applies."),
  in_reply_to_id: z.number().int().optional().describe("The comment ID to reply to."),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  body: z.string().describe("The text of the comment."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  html_url: z.string().url().describe("HTML URL for the pull request review comment."),
  pull_request_url: z.string().url().describe("URL for the pull request that the review comment belongs to."),
  author_association: authorassociationSchema.describe("How the author is associated with the repository."),
  _links: z.object({
    self: z.object({
      href: z.string().url(),
    }),
    html: z.object({
      href: z.string().url(),
    }),
    pull_request: z.object({
      href: z.string().url(),
    }),
  }),
  start_line: z.number().int().nullable().optional().describe("The first line of the range for a multi-line comment."),
  original_start_line: z.number().int().nullable().optional().describe("The first line of the range for a multi-line comment."),
  start_side: z.enum(["LEFT", "RIGHT"]).nullable().optional().default("RIGHT").describe("The side of the first line of the range for a multi-line comment."),
  line: z.number().int().optional().describe("The line of the blob to which the comment applies. The last line of the range for a multi-line comment"),
  original_line: z.number().int().optional().describe("The line of the blob to which the comment applies. The last line of the range for a multi-line comment"),
  side: z.enum(["LEFT", "RIGHT"]).optional().default("RIGHT").describe("The side of the diff to which the comment applies. The side of the last line of the range for a multi-line comment"),
  subject_type: z.enum(["line", "file"]).optional().describe("The level at which the comment is targeted, can be a diff line or a file."),
  reactions: reactionrollupSchema.optional(),
  body_html: z.string().optional(),
  body_text: z.string().optional(),
}).describe("Pull Request Review Comments are comments on a portion of the Pull Request's diff.").meta({ id: 'pullrequestreviewcomment' })
export type pullrequestreviewcomment = z.infer<typeof pullrequestreviewcommentSchema>

export const simplerepositorySchema = z.object({
  id: z.number().int().describe("A unique identifier of the repository."),
  node_id: z.string().describe("The GraphQL identifier of the repository."),
  name: z.string().describe("The name of the repository."),
  full_name: z.string().describe("The full, globally unique, name of the repository."),
  owner: simpleuserSchema.describe("A GitHub user."),
  private: z.boolean().describe("Whether the repository is private."),
  html_url: z.string().url().describe("The URL to view the repository on GitHub.com."),
  description: z.string().nullable().describe("The repository description."),
  fork: z.boolean().describe("Whether the repository is a fork."),
  url: z.string().url().describe("The URL to get more information about the repository from the GitHub API."),
  archive_url: z.string().describe("A template for the API URL to download the repository as an archive."),
  assignees_url: z.string().describe("A template for the API URL to list the available assignees for issues in the repository."),
  blobs_url: z.string().describe("A template for the API URL to create or retrieve a raw Git blob in the repository."),
  branches_url: z.string().describe("A template for the API URL to get information about branches in the repository."),
  collaborators_url: z.string().describe("A template for the API URL to get information about collaborators of the repository."),
  comments_url: z.string().describe("A template for the API URL to get information about comments on the repository."),
  commits_url: z.string().describe("A template for the API URL to get information about commits on the repository."),
  compare_url: z.string().describe("A template for the API URL to compare two commits or refs."),
  contents_url: z.string().describe("A template for the API URL to get the contents of the repository."),
  contributors_url: z.string().url().describe("A template for the API URL to list the contributors to the repository."),
  deployments_url: z.string().url().describe("The API URL to list the deployments of the repository."),
  downloads_url: z.string().url().describe("The API URL to list the downloads on the repository."),
  events_url: z.string().url().describe("The API URL to list the events of the repository."),
  forks_url: z.string().url().describe("The API URL to list the forks of the repository."),
  git_commits_url: z.string().describe("A template for the API URL to get information about Git commits of the repository."),
  git_refs_url: z.string().describe("A template for the API URL to get information about Git refs of the repository."),
  git_tags_url: z.string().describe("A template for the API URL to get information about Git tags of the repository."),
  issue_comment_url: z.string().describe("A template for the API URL to get information about issue comments on the repository."),
  issue_events_url: z.string().describe("A template for the API URL to get information about issue events on the repository."),
  issues_url: z.string().describe("A template for the API URL to get information about issues on the repository."),
  keys_url: z.string().describe("A template for the API URL to get information about deploy keys on the repository."),
  labels_url: z.string().describe("A template for the API URL to get information about labels of the repository."),
  languages_url: z.string().url().describe("The API URL to get information about the languages of the repository."),
  merges_url: z.string().url().describe("The API URL to merge branches in the repository."),
  milestones_url: z.string().describe("A template for the API URL to get information about milestones of the repository."),
  notifications_url: z.string().describe("A template for the API URL to get information about notifications on the repository."),
  pulls_url: z.string().describe("A template for the API URL to get information about pull requests on the repository."),
  releases_url: z.string().describe("A template for the API URL to get information about releases on the repository."),
  stargazers_url: z.string().url().describe("The API URL to list the stargazers on the repository."),
  statuses_url: z.string().describe("A template for the API URL to get information about statuses of a commit."),
  subscribers_url: z.string().url().describe("The API URL to list the subscribers on the repository."),
  subscription_url: z.string().url().describe("The API URL to subscribe to notifications for this repository."),
  tags_url: z.string().url().describe("The API URL to get information about tags on the repository."),
  teams_url: z.string().url().describe("The API URL to list the teams on the repository."),
  trees_url: z.string().describe("A template for the API URL to create or retrieve a raw Git tree of the repository."),
  hooks_url: z.string().url().describe("The API URL to list the hooks on the repository."),
}).describe("A GitHub repository.").meta({ id: 'simplerepository' })
export type simplerepository = z.infer<typeof simplerepositorySchema>

export const nullableissuereferenceSchema = z.object({
  number: z.number().int().describe("The number of the referenced issue."),
  title: z.string().describe("The title of the referenced issue."),
  state: z.string().describe("The state of the referenced issue."),
  state_reason: z.string().nullable().optional().describe("The reason for the referenced issue's state."),
  repository: simplerepositorySchema.describe("A GitHub repository."),
  issue_type: z.object({
    id: z.number().int().describe("The unique identifier of the issue type."),
    node_id: z.string().describe("The node identifier of the issue type."),
    name: z.string().describe("The name of the issue type."),
    color: z.string().nullable().optional().describe("The color of the issue type."),
  }).nullable().describe("The type of the referenced issue."),
}).nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events).").meta({ id: 'nullableissuereference' })
export type nullableissuereference = z.infer<typeof nullableissuereferenceSchema>

export const blockingremovedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  blocking: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Blocking Removed Issue Event").meta({ id: 'blockingremovedissueevent' })
export type blockingremovedissueevent = z.infer<typeof blockingremovedissueeventSchema>

export const blockingaddedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  blocking: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Blocking Added Issue Event").meta({ id: 'blockingaddedissueevent' })
export type blockingaddedissueevent = z.infer<typeof blockingaddedissueeventSchema>

export const blockedbyremovedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  blocked_by: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Blocked-by Removed Issue Event").meta({ id: 'blockedbyremovedissueevent' })
export type blockedbyremovedissueevent = z.infer<typeof blockedbyremovedissueeventSchema>

export const blockedbyaddedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  blocked_by: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Blocked-by Added Issue Event").meta({ id: 'blockedbyaddedissueevent' })
export type blockedbyaddedissueevent = z.infer<typeof blockedbyaddedissueeventSchema>

export const parentissueremovedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  parent_issue: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Parent-issue Removed Issue Event").meta({ id: 'parentissueremovedissueevent' })
export type parentissueremovedissueevent = z.infer<typeof parentissueremovedissueeventSchema>

export const parentissueaddedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  parent_issue: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Parent-issue Added Issue Event").meta({ id: 'parentissueaddedissueevent' })
export type parentissueaddedissueevent = z.infer<typeof parentissueaddedissueeventSchema>

export const subissueremovedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  sub_issue: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Sub-issue Removed Issue Event").meta({ id: 'subissueremovedissueevent' })
export type subissueremovedissueevent = z.infer<typeof subissueremovedissueeventSchema>

export const subissueaddedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  sub_issue: nullableissuereferenceSchema.nullable().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
}).describe("Sub-issue Added Issue Event").meta({ id: 'subissueaddedissueevent' })
export type subissueaddedissueevent = z.infer<typeof subissueaddedissueeventSchema>

export const issuetypewebhookSchema = z.object({
  id: z.number().int().describe("The unique identifier of the issue type."),
  name: z.string().describe("The name of the issue type."),
  color: z.enum(["gray", "blue", "green", "yellow", "orange", "red", "pink", "purple"]).nullable().optional().describe("The color of the issue type."),
}).nullable().describe("The type of issue.")
export type issuetypewebhook = z.infer<typeof issuetypewebhookSchema>

export const nullableissueeventintentSchema = z.object({
  rationale: z.string().nullable().optional().describe("The reasoning the agent provided for the change."),
  confidence: z.enum(["LOW", "MEDIUM", "HIGH"]).nullable().optional().describe("The confidence level the agent had when performing this action."),
}).nullable().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent.")
export type nullableissueeventintent = z.infer<typeof nullableissueeventintentSchema>

export const issuetypechangedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  issue_type: issuetypewebhookSchema.nullable().describe("The type of issue."),
  prev_issue_type: issuetypewebhookSchema.nullable().describe("The type of issue."),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Issue Type Changed Issue Event").meta({ id: 'issuetypechangedissueevent' })
export type issuetypechangedissueevent = z.infer<typeof issuetypechangedissueeventSchema>

export const issuetyperemovedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  prev_issue_type: issuetypewebhookSchema.nullable().describe("The type of issue."),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Issue Type Removed Issue Event").meta({ id: 'issuetyperemovedissueevent' })
export type issuetyperemovedissueevent = z.infer<typeof issuetyperemovedissueeventSchema>

export const issuetypeaddedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  issue_type: issuetypewebhookSchema.nullable().describe("The type of issue."),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Issue Type Added Issue Event").meta({ id: 'issuetypeaddedissueevent' })
export type issuetypeaddedissueevent = z.infer<typeof issuetypeaddedissueeventSchema>

export const integrationSchema = z.object({
  id: z.number().int().describe("Unique identifier of the GitHub app"),
  slug: z.string().optional().describe("The slug name of the GitHub app"),
  node_id: z.string(),
  client_id: z.string().optional(),
  owner: z.union([simpleuserSchema, enterpriseSchema]),
  name: z.string().describe("The name of the GitHub app"),
  description: z.string().nullable(),
  external_url: z.string().url(),
  html_url: z.string().url(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  permissions: z.object({
    issues: z.string().optional(),
    checks: z.string().optional(),
    metadata: z.string().optional(),
    contents: z.string().optional(),
    deployments: z.string().optional(),
  }).describe("The set of permissions for the GitHub app"),
  events: z.array(z.string()).describe("The list of events for the GitHub app. Note that the `installation_target`, `security_advisory`, and `meta` events are not included because they are global events and not specific to an installation."),
  installations_count: z.number().int().optional().describe("The number of installations associated with the GitHub app. Only returned when the integration is requesting details about itself."),
}).nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub.")
export type integration = z.infer<typeof integrationSchema>

export const convertednotetoissueissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: integrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  project_card: z.object({
    id: z.number().int(),
    url: z.string().url(),
    project_id: z.number().int(),
    project_url: z.string().url(),
    column_name: z.string(),
    previous_column_name: z.string().optional(),
  }).optional(),
}).describe("Converted Note to Issue Issue Event").meta({ id: 'convertednotetoissueissueevent' })
export type convertednotetoissueissueevent = z.infer<typeof convertednotetoissueissueeventSchema>

export const removedfromprojectissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  project_card: z.object({
    id: z.number().int(),
    url: z.string().url(),
    project_id: z.number().int(),
    project_url: z.string().url(),
    column_name: z.string(),
    previous_column_name: z.string().optional(),
  }).optional(),
}).describe("Removed from Project Issue Event").meta({ id: 'removedfromprojectissueevent' })
export type removedfromprojectissueevent = z.infer<typeof removedfromprojectissueeventSchema>

export const movedcolumninprojectissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  project_card: z.object({
    id: z.number().int(),
    url: z.string().url(),
    project_id: z.number().int(),
    project_url: z.string().url(),
    column_name: z.string(),
    previous_column_name: z.string().optional(),
  }).optional(),
}).describe("Moved Column in Project Issue Event").meta({ id: 'movedcolumninprojectissueevent' })
export type movedcolumninprojectissueevent = z.infer<typeof movedcolumninprojectissueeventSchema>

export const addedtoprojectissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  project_card: z.object({
    id: z.number().int(),
    url: z.string().url(),
    project_id: z.number().int(),
    project_url: z.string().url(),
    column_name: z.string(),
    previous_column_name: z.string().optional(),
  }).optional(),
}).describe("Added to Project Issue Event").meta({ id: 'addedtoprojectissueevent' })
export type addedtoprojectissueevent = z.infer<typeof addedtoprojectissueeventSchema>

export const lockedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  lock_reason: z.string().nullable(),
}).describe("Locked Issue Event").meta({ id: 'lockedissueevent' })
export type lockedissueevent = z.infer<typeof lockedissueeventSchema>

export const reviewdismissedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  dismissed_review: z.object({
    state: z.string(),
    review_id: z.number().int(),
    dismissal_message: z.string().nullable(),
    dismissal_commit_id: z.string().optional(),
  }),
}).describe("Review Dismissed Issue Event").meta({ id: 'reviewdismissedissueevent' })
export type reviewdismissedissueevent = z.infer<typeof reviewdismissedissueeventSchema>

export const nullableteamsimpleSchema = z.object({
  id: z.number().int().describe("Unique identifier of the team"),
  node_id: z.string(),
  url: z.string().url().describe("URL for the team"),
  members_url: z.string(),
  name: z.string().describe("Name of the team"),
  description: z.string().nullable().describe("Description of the team"),
  permission: z.string().describe("Permission that the team will have for its repositories"),
  privacy: z.string().optional().describe("The level of privacy this team should have"),
  notification_setting: z.string().optional().describe("The notification setting the team has set"),
  html_url: z.string().url(),
  repositories_url: z.string().url(),
  slug: z.string(),
  ldap_dn: z.string().optional().describe("Distinguished Name (DN) that team maps to within LDAP environment"),
  type: z.enum(["enterprise", "organization"]).describe("The ownership type of the team"),
  organization_id: z.number().int().optional().describe("Unique identifier of the organization to which this team belongs"),
  enterprise_id: z.number().int().optional().describe("Unique identifier of the enterprise to which this team belongs"),
}).nullable().describe("Groups of organization members that gives permissions on specified repositories.")
export type nullableteamsimple = z.infer<typeof nullableteamsimpleSchema>

export const teamSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  privacy: z.string().optional(),
  notification_setting: z.string().optional(),
  permission: z.string(),
  permissions: z.object({
    pull: z.boolean(),
    triage: z.boolean(),
    push: z.boolean(),
    maintain: z.boolean(),
    admin: z.boolean(),
  }).optional(),
  url: z.string().url(),
  html_url: z.string().url(),
  members_url: z.string(),
  repositories_url: z.string().url(),
  type: z.enum(["enterprise", "organization"]).describe("The ownership type of the team"),
  access_source: z.enum(["direct", "organization", "enterprise"]).optional().describe("How the team's access to the repository was granted. This property is only\npresent when the team is returned in a repository context, such as\n`GET /repos/{owner}/{repo}/teams`."),
  organization_id: z.number().int().optional().describe("Unique identifier of the organization to which this team belongs"),
  enterprise_id: z.number().int().optional().describe("Unique identifier of the enterprise to which this team belongs"),
  parent: nullableteamsimpleSchema.nullable().describe("Groups of organization members that gives permissions on specified repositories."),
}).describe("Groups of organization members that gives permissions on specified repositories.")
export type team = z.infer<typeof teamSchema>

export const reviewrequestremovedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  review_requester: simpleuserSchema.describe("A GitHub user."),
  requested_team: teamSchema.optional().describe("Groups of organization members that gives permissions on specified repositories."),
  requested_reviewer: simpleuserSchema.optional().describe("A GitHub user."),
}).describe("Review Request Removed Issue Event").meta({ id: 'reviewrequestremovedissueevent' })
export type reviewrequestremovedissueevent = z.infer<typeof reviewrequestremovedissueeventSchema>

export const reviewrequestedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  review_requester: simpleuserSchema.describe("A GitHub user."),
  requested_team: teamSchema.optional().describe("Groups of organization members that gives permissions on specified repositories."),
  requested_reviewer: simpleuserSchema.optional().describe("A GitHub user."),
}).describe("Review Requested Issue Event").meta({ id: 'reviewrequestedissueevent' })
export type reviewrequestedissueevent = z.infer<typeof reviewrequestedissueeventSchema>

export const renamedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  rename: z.object({
    from: z.string(),
    to: z.string(),
  }),
}).describe("Renamed Issue Event").meta({ id: 'renamedissueevent' })
export type renamedissueevent = z.infer<typeof renamedissueeventSchema>

export const demilestonedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  milestone: z.object({
    title: z.string(),
  }),
}).describe("Demilestoned Issue Event").meta({ id: 'demilestonedissueevent' })
export type demilestonedissueevent = z.infer<typeof demilestonedissueeventSchema>

export const milestonedissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  milestone: z.object({
    title: z.string(),
  }),
}).describe("Milestoned Issue Event").meta({ id: 'milestonedissueevent' })
export type milestonedissueevent = z.infer<typeof milestonedissueeventSchema>

export const unlabeledissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  label: z.object({
    name: z.string(),
    color: z.string(),
  }),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Unlabeled Issue Event").meta({ id: 'unlabeledissueevent' })
export type unlabeledissueevent = z.infer<typeof unlabeledissueeventSchema>

export const labeledissueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string(),
  actor: simpleuserSchema.describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string(),
  performed_via_github_app: nullableintegrationSchema.nullable().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  label: z.object({
    name: z.string(),
    color: z.string(),
  }),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
}).describe("Labeled Issue Event").meta({ id: 'labeledissueevent' })
export type labeledissueevent = z.infer<typeof labeledissueeventSchema>

export const nullableissueSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string().url().describe("URL for the issue"),
  repository_url: z.string().url(),
  labels_url: z.string(),
  comments_url: z.string().url(),
  events_url: z.string().url(),
  html_url: z.string().url(),
  number: z.number().int().describe("Number uniquely identifying the issue within its repository"),
  state: z.string().describe("State of the issue; either 'open' or 'closed'"),
  status: z.object({
    id: z.number().int().describe("The stable identifier of the planning status."),
    name: z.string().describe("The display name of the planning status, which may change in the future."),
    category: z.string().describe("A stable identifier for the category, such as `backlog`, `planned`, `started`, `completed`, `not_planned` or `duplicate`. Clients should expect new keys to be added."),
  }).nullable().optional().describe("The status of the issue, or `null` if it has none. Issue statuses are in public preview and subject to change."),
  state_reason: z.enum(["completed", "reopened", "not_planned", "duplicate"]).nullable().optional().describe("The reason for the current state"),
  title: z.string().describe("Title of the issue"),
  body: z.string().nullable().optional().describe("Contents of the issue"),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  labels: z.array(z.union([z.string(), z.object({
    id: z.number().int().optional(),
    node_id: z.string().optional(),
    url: z.string().url().optional(),
    name: z.string().optional(),
    description: z.string().nullable().optional(),
    color: z.string().nullable().optional(),
    default: z.boolean().optional(),
    archived_by: simpleuserSchema.nullable().optional().describe("The user who archived the label, or `null` if it has not been archived."),
  })])).describe("Labels to associate with this issue; pass one or more label names to replace the set of labels on this issue; send an empty array to clear all labels from the issue; note that the labels are silently dropped for users without push access to the repository"),
  assignee: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  assignees: z.array(simpleuserSchema).optional(),
  milestone: nullablemilestoneSchema.nullable().describe("A collection of related issues and pull requests."),
  locked: z.boolean(),
  active_lock_reason: z.string().nullable().optional(),
  comments: z.number().int(),
  pull_request: z.object({
    merged_at: z.string().datetime().nullable().optional(),
    diff_url: z.string().url().nullable(),
    html_url: z.string().url().nullable(),
    patch_url: z.string().url().nullable(),
    url: z.string().url().nullable(),
  }).optional(),
  closed_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  draft: z.boolean().optional(),
  closed_by: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  body_html: z.string().optional(),
  body_text: z.string().optional(),
  timeline_url: z.string().url().optional(),
  type: issuetypeSchema.nullable().optional().describe("The type assigned to the issue. This is only present for issues in repositories where issue types are supported."),
  repository: repositorySchema.optional().describe("A repository on GitHub."),
  performed_via_github_app: nullableintegrationSchema.nullable().optional().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
  author_association: authorassociationSchema.optional().describe("How the author is associated with the repository."),
  reactions: reactionrollupSchema.optional(),
  sub_issues_summary: subissuessummarySchema.optional(),
  parent_issue_url: z.string().url().nullable().optional().describe("URL to get the parent issue of this issue, if it is a sub-issue"),
  pinned_comment: nullableissuecommentSchema.nullable().optional().describe("Comments provide a way for people to collaborate on an issue."),
  issue_dependencies_summary: issuedependenciessummarySchema.optional(),
  issue_field_values: z.array(issuefieldvalueSchema).optional(),
}).nullable().describe("Issues are a great way to keep track of tasks, enhancements, and bugs for your projects.").meta({ id: 'nullableissue' })
export type nullableissue = z.infer<typeof nullableissueSchema>

export const issueeventlabelSchema = z.object({
  name: z.string().nullable(),
  color: z.string().nullable(),
}).describe("Issue Event Label")
export type issueeventlabel = z.infer<typeof issueeventlabelSchema>

export const issueeventdismissedreviewSchema = z.object({
  state: z.string(),
  review_id: z.number().int(),
  dismissal_message: z.string().nullable(),
  dismissal_commit_id: z.string().nullable().optional(),
})
export type issueeventdismissedreview = z.infer<typeof issueeventdismissedreviewSchema>

export const issueeventmilestoneSchema = z.object({
  title: z.string(),
}).describe("Issue Event Milestone")
export type issueeventmilestone = z.infer<typeof issueeventmilestoneSchema>

export const issueeventprojectcardSchema = z.object({
  url: z.string().url(),
  id: z.number().int(),
  project_url: z.string().url(),
  project_id: z.number().int(),
  column_name: z.string(),
  previous_column_name: z.string().optional(),
}).describe("Issue Event Project Card")
export type issueeventprojectcard = z.infer<typeof issueeventprojectcardSchema>

export const issueeventrenameSchema = z.object({
  from: z.string(),
  to: z.string(),
}).describe("Issue Event Rename")
export type issueeventrename = z.infer<typeof issueeventrenameSchema>

const _issueeventSchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  url: z.string().url(),
  actor: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  event: z.string(),
  commit_id: z.string().nullable(),
  commit_url: z.string().nullable(),
  created_at: z.string().datetime(),
  issue: nullableissueSchema.nullable().optional().describe("Issues are a great way to keep track of tasks, enhancements, and bugs for your projects."),
  label: issueeventlabelSchema.optional().describe("Issue Event Label"),
  assignee: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  assigner: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  review_requester: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  requested_reviewer: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  requested_team: teamSchema.optional().describe("Groups of organization members that gives permissions on specified repositories."),
  dismissed_review: issueeventdismissedreviewSchema.optional(),
  milestone: issueeventmilestoneSchema.optional().describe("Issue Event Milestone"),
  project_card: issueeventprojectcardSchema.optional().describe("Issue Event Project Card"),
  rename: issueeventrenameSchema.optional().describe("Issue Event Rename"),
  issue_type: issuetypewebhookSchema.nullable().optional().describe("The type of issue."),
  prev_issue_type: issuetypewebhookSchema.nullable().optional().describe("The type of issue."),
  sub_issue: nullableissuereferenceSchema.nullable().optional().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
  parent_issue: nullableissuereferenceSchema.nullable().optional().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
  blocked_by: nullableissuereferenceSchema.nullable().optional().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
  blocking: nullableissuereferenceSchema.nullable().optional().describe("A minimal reference to an issue linked from a timeline event (e.g. sub-issue, parent-issue, or dependency events)."),
  intent: nullableissueeventintentSchema.nullable().optional().describe("The intent behind an agent's action on an issue, including the rationale and confidence. Present (and `null` when the event carried no agent intent) on supported event types while the issue suggestions feature is enabled for the repository; the property is omitted entirely when the feature is disabled or the event type does not support intent."),
  author_association: authorassociationSchema.optional().describe("How the author is associated with the repository."),
  lock_reason: z.string().nullable().optional(),
  performed_via_github_app: nullableintegrationSchema.nullable().optional().describe("GitHub apps are a new way to extend GitHub. They can be installed directly on organizations and user accounts and granted access to specific repositories. They come with granular permissions and built-in webhooks. GitHub apps are first class actors within GitHub."),
}).describe("Issue Event").meta({ id: 'issueevent' })

export const issueeventSchema: z.ZodType<any> = _issueeventSchema
export type issueevent = z.infer<typeof issueeventSchema>

export const commitcommentSchema = z.object({
  html_url: z.string().url(),
  url: z.string().url(),
  id: z.number().int(),
  node_id: z.string(),
  body: z.string(),
  path: z.string().nullable(),
  position: z.number().int().nullable(),
  line: z.number().int().nullable(),
  commit_id: z.string(),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  author_association: authorassociationSchema.describe("How the author is associated with the repository."),
  reactions: reactionrollupSchema.optional(),
}).describe("Commit Comment")
export type commitcomment = z.infer<typeof commitcommentSchema>

export const securityandanalysisSchema = z.object({
  advanced_security: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional().describe("Enable or disable GitHub Advanced Security for the repository.\n\nFor standalone Code Scanning or Secret Protection products, this parameter cannot be used.\n"),
  code_security: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  dependabot_security_updates: z.object({
    status: z.enum(["enabled", "disabled"]).optional().describe("The enablement status of Dependabot security updates for the repository."),
  }).optional().describe("Enable or disable Dependabot security updates for the repository."),
  secret_scanning: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  secret_scanning_push_protection: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  secret_scanning_non_provider_patterns: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  secret_scanning_ai_detection: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  secret_scanning_delegated_alert_dismissal: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  secret_scanning_delegated_bypass: z.object({
    status: z.enum(["enabled", "disabled"]).optional(),
  }).optional(),
  secret_scanning_delegated_bypass_options: z.object({
    reviewers: z.array(z.object({
      reviewer_id: z.number().int().describe("The ID of the team or role selected as a bypass reviewer"),
      reviewer_type: z.enum(["TEAM", "ROLE"]).describe("The type of the bypass reviewer"),
      mode: z.enum(["ALWAYS", "EXEMPT"]).optional().default("ALWAYS").describe("The bypass mode for the reviewer"),
    })).optional().describe("The bypass reviewers for secret scanning delegated bypass"),
  }).optional(),
}).nullable()
export type securityandanalysis = z.infer<typeof securityandanalysisSchema>

export const pullrequestsimpleSchema = z.object({
  url: z.string().url(),
  id: z.number().int(),
  node_id: z.string(),
  html_url: z.string().url(),
  diff_url: z.string().url(),
  patch_url: z.string().url(),
  issue_url: z.string().url(),
  commits_url: z.string().url(),
  review_comments_url: z.string().url(),
  review_comment_url: z.string(),
  comments_url: z.string().url(),
  statuses_url: z.string().url(),
  number: z.number().int(),
  state: z.string(),
  locked: z.boolean(),
  title: z.string(),
  user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  body: z.string().nullable(),
  labels: z.array(z.object({
    id: z.number().int(),
    node_id: z.string(),
    url: z.string(),
    name: z.string(),
    description: z.string(),
    color: z.string(),
    default: z.boolean(),
    archived_by: simpleuserSchema.nullable().describe("The user who archived the label, or `null` if it has not been archived."),
  })),
  milestone: nullablemilestoneSchema.nullable().describe("A collection of related issues and pull requests."),
  active_lock_reason: z.string().nullable().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  closed_at: z.string().datetime().nullable(),
  merged_at: z.string().datetime().nullable(),
  merge_commit_sha: z.string().nullable(),
  assignee: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  assignees: z.array(simpleuserSchema).optional(),
  requested_reviewers: z.array(simpleuserSchema).optional(),
  requested_teams: z.array(teamSchema).optional(),
  head: z.object({
    label: z.string(),
    ref: z.string(),
    repo: repositorySchema.describe("A repository on GitHub."),
    sha: z.string(),
    user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  }),
  base: z.object({
    label: z.string(),
    ref: z.string(),
    repo: repositorySchema.describe("A repository on GitHub."),
    sha: z.string(),
    user: nullablesimpleuserSchema.nullable().describe("A GitHub user."),
  }),
  _links: z.object({
    comments: linkSchema.describe("Hypermedia Link"),
    commits: linkSchema.describe("Hypermedia Link"),
    statuses: linkSchema.describe("Hypermedia Link"),
    html: linkSchema.describe("Hypermedia Link"),
    issue: linkSchema.describe("Hypermedia Link"),
    review_comments: linkSchema.describe("Hypermedia Link"),
    review_comment: linkSchema.describe("Hypermedia Link"),
    self: linkSchema.describe("Hypermedia Link"),
  }),
  author_association: authorassociationSchema.describe("How the author is associated with the repository."),
  auto_merge: automergeSchema.nullable().describe("The status of auto merging a pull request."),
  stack: pullrequeststackSchema.nullable().optional().describe("The stack information associated with a pull request."),
  draft: z.boolean().optional().describe("Indicates whether or not the pull request is a draft."),
}).describe("Pull Request Simple").meta({ id: 'pullrequestsimple' })
export type pullrequestsimple = z.infer<typeof pullrequestsimpleSchema>

export const nullablerepositorySchema = z.object({
  id: z.number().int().describe("Unique identifier of the repository"),
  node_id: z.string(),
  name: z.string().describe("The name of the repository."),
  full_name: z.string(),
  license: nullablelicensesimpleSchema.nullable().describe("License Simple"),
  forks: z.number().int(),
  permissions: z.object({
    admin: z.boolean(),
    pull: z.boolean(),
    triage: z.boolean().optional(),
    push: z.boolean(),
    maintain: z.boolean().optional(),
  }).optional(),
  owner: simpleuserSchema.describe("A GitHub user."),
  private: z.boolean().default(false).describe("Whether the repository is private or public."),
  html_url: z.string().url(),
  description: z.string().nullable(),
  fork: z.boolean(),
  url: z.string().url(),
  archive_url: z.string(),
  assignees_url: z.string(),
  blobs_url: z.string(),
  branches_url: z.string(),
  collaborators_url: z.string(),
  comments_url: z.string(),
  commits_url: z.string(),
  compare_url: z.string(),
  contents_url: z.string(),
  contributors_url: z.string().url(),
  deployments_url: z.string().url(),
  downloads_url: z.string().url(),
  events_url: z.string().url(),
  forks_url: z.string().url(),
  git_commits_url: z.string(),
  git_refs_url: z.string(),
  git_tags_url: z.string(),
  git_url: z.string(),
  issue_comment_url: z.string(),
  issue_events_url: z.string(),
  issues_url: z.string(),
  keys_url: z.string(),
  labels_url: z.string(),
  languages_url: z.string().url(),
  merges_url: z.string().url(),
  milestones_url: z.string(),
  notifications_url: z.string(),
  pulls_url: z.string(),
  releases_url: z.string(),
  ssh_url: z.string(),
  stargazers_url: z.string().url(),
  statuses_url: z.string(),
  subscribers_url: z.string().url(),
  subscription_url: z.string().url(),
  tags_url: z.string().url(),
  teams_url: z.string().url(),
  trees_url: z.string(),
  clone_url: z.string(),
  mirror_url: z.string().url().nullable(),
  hooks_url: z.string().url(),
  svn_url: z.string().url(),
  homepage: z.string().url().nullable(),
  language: z.string().nullable(),
  forks_count: z.number().int(),
  stargazers_count: z.number().int(),
  watchers_count: z.number().int(),
  size: z.number().int().describe("The size of the repository, in kilobytes. Size is calculated hourly. When a repository is initially created, the size is 0."),
  default_branch: z.string().describe("The default branch of the repository."),
  open_issues_count: z.number().int(),
  is_template: z.boolean().optional().default(false).describe("Whether this repository acts as a template that can be used to generate new repositories."),
  topics: z.array(z.string()).optional(),
  has_issues: z.boolean().default(true).describe("Whether issues are enabled."),
  has_projects: z.boolean().default(true).describe("Whether projects are enabled."),
  has_wiki: z.boolean().default(true).describe("Whether the wiki is enabled."),
  has_pages: z.boolean(),
  has_downloads: z.boolean().default(true).describe("Whether downloads are enabled."),
  has_discussions: z.boolean().optional().default(false).describe("Whether discussions are enabled."),
  has_pull_requests: z.boolean().optional().default(true).describe("Whether pull requests are enabled."),
  pull_request_creation_policy: z.enum(["all", "collaborators_only"]).optional().describe("The policy controlling who can create pull requests: all or collaborators_only."),
  archived: z.boolean().default(false).describe("Whether the repository is archived."),
  disabled: z.boolean().describe("Returns whether or not this repository disabled."),
  visibility: z.string().optional().default("public").describe("The repository visibility: public, private, or internal."),
  pushed_at: z.string().datetime().nullable(),
  created_at: z.string().datetime().nullable(),
  updated_at: z.string().datetime().nullable(),
  allow_rebase_merge: z.boolean().optional().default(true).describe("Whether to allow rebase merges for pull requests."),
  temp_clone_token: z.string().optional().describe("When present and non-empty, a temporary credential for read-only Git access to this repository.\nIt expires five minutes after generation and cannot be used to push changes.\nTreat this value as sensitive and avoid recording it in logs."),
  allow_squash_merge: z.boolean().optional().default(true).describe("Whether to allow squash merges for pull requests."),
  allow_auto_merge: z.boolean().optional().default(false).describe("Whether to allow Auto-merge to be used on pull requests."),
  delete_branch_on_merge: z.boolean().optional().default(false).describe("Whether to delete head branches when pull requests are merged"),
  allow_update_branch: z.boolean().optional().default(false).describe("Whether or not a pull request head branch that is behind its base branch can always be updated even if it is not required to be up to date before merging."),
  use_squash_pr_title_as_default: z.boolean().optional().default(false).describe("Whether a squash merge commit can use the pull request title as default. **This property is closing down. Please use `squash_merge_commit_title` instead."),
  squash_merge_commit_title: z.enum(["PR_TITLE", "COMMIT_OR_PR_TITLE"]).optional().describe("The default value for a squash merge commit title:\n\n- `PR_TITLE` - default to the pull request's title.\n- `COMMIT_OR_PR_TITLE` - default to the commit's title (if only one commit) or the pull request's title (when more than one commit)."),
  squash_merge_commit_message: z.enum(["PR_BODY", "COMMIT_MESSAGES", "BLANK"]).optional().describe("The default value for a squash merge commit message:\n\n- `PR_BODY` - default to the pull request's body.\n- `COMMIT_MESSAGES` - default to the branch's commit messages.\n- `BLANK` - default to a blank commit message."),
  merge_commit_title: z.enum(["PR_TITLE", "MERGE_MESSAGE"]).optional().describe("The default value for a merge commit title.\n\n- `PR_TITLE` - default to the pull request's title.\n- `MERGE_MESSAGE` - default to the classic title for a merge message (e.g., Merge pull request #123 from branch-name)."),
  merge_commit_message: z.enum(["PR_BODY", "PR_TITLE", "BLANK"]).optional().describe("The default value for a merge commit message.\n\n- `PR_TITLE` - default to the pull request's title.\n- `PR_BODY` - default to the pull request's body.\n- `BLANK` - default to a blank commit message."),
  allow_merge_commit: z.boolean().optional().default(true).describe("Whether to allow merge commits for pull requests."),
  allow_forking: z.boolean().optional().describe("Whether to allow forking this repo"),
  web_commit_signoff_required: z.boolean().optional().default(false).describe("Whether to require contributors to sign off on web-based commits"),
  open_issues: z.number().int(),
  watchers: z.number().int(),
  master_branch: z.string().optional(),
  starred_at: z.string().optional(),
  anonymous_access_enabled: z.boolean().optional().describe("Whether anonymous git access is enabled for this repository"),
  code_search_index_status: z.object({
    lexical_search_ok: z.boolean().optional(),
    lexical_commit_sha: z.string().optional(),
  }).optional().describe("The status of the code search index for this repository"),
}).nullable().describe("A repository on GitHub.").meta({ id: 'nullablerepository' })
export type nullablerepository = z.infer<typeof nullablerepositorySchema>

export const codeofconductsimpleSchema = z.object({
  url: z.string().url(),
  key: z.string(),
  name: z.string(),
  html_url: z.string().url().nullable(),
}).describe("Code of Conduct Simple")
export type codeofconductsimple = z.infer<typeof codeofconductsimpleSchema>

export const fullrepositorySchema = z.object({
  id: z.number().int(),
  node_id: z.string(),
  name: z.string(),
  full_name: z.string(),
  owner: simpleuserSchema.describe("A GitHub user."),
  private: z.boolean(),
  html_url: z.string().url(),
  description: z.string().nullable(),
  fork: z.boolean(),
  url: z.string().url(),
  archive_url: z.string(),
  assignees_url: z.string(),
  blobs_url: z.string(),
  branches_url: z.string(),
  collaborators_url: z.string(),
  comments_url: z.string(),
  commits_url: z.string(),
  compare_url: z.string(),
  contents_url: z.string(),
  contributors_url: z.string().url(),
  deployments_url: z.string().url(),
  downloads_url: z.string().url(),
  events_url: z.string().url(),
  forks_url: z.string().url(),
  git_commits_url: z.string(),
  git_refs_url: z.string(),
  git_tags_url: z.string(),
  git_url: z.string(),
  issue_comment_url: z.string(),
  issue_events_url: z.string(),
  issues_url: z.string(),
  keys_url: z.string(),
  labels_url: z.string(),
  languages_url: z.string().url(),
  merges_url: z.string().url(),
  milestones_url: z.string(),
  notifications_url: z.string(),
  pulls_url: z.string(),
  releases_url: z.string(),
  ssh_url: z.string(),
  stargazers_url: z.string().url(),
  statuses_url: z.string(),
  subscribers_url: z.string().url(),
  subscription_url: z.string().url(),
  tags_url: z.string().url(),
  teams_url: z.string().url(),
  trees_url: z.string(),
  clone_url: z.string(),
  mirror_url: z.string().url().nullable(),
  hooks_url: z.string().url(),
  svn_url: z.string().url(),
  homepage: z.string().url().nullable(),
  language: z.string().nullable(),
  forks_count: z.number().int(),
  stargazers_count: z.number().int(),
  watchers_count: z.number().int(),
  size: z.number().int().describe("The size of the repository, in kilobytes. Size is calculated hourly. When a repository is initially created, the size is 0."),
  default_branch: z.string(),
  open_issues_count: z.number().int(),
  is_template: z.boolean().optional(),
  topics: z.array(z.string()).optional(),
  has_issues: z.boolean(),
  has_projects: z.boolean(),
  has_wiki: z.boolean(),
  has_pages: z.boolean(),
  has_downloads: z.boolean().optional(),
  has_discussions: z.boolean(),
  has_pull_requests: z.boolean().optional(),
  pull_request_creation_policy: z.enum(["all", "collaborators_only"]).optional().describe("The policy controlling who can create pull requests: all or collaborators_only."),
  archived: z.boolean(),
  disabled: z.boolean().describe("Returns whether or not this repository disabled."),
  visibility: z.string().optional().describe("The repository visibility: public, private, or internal."),
  pushed_at: z.string().datetime(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  permissions: z.object({
    admin: z.boolean(),
    maintain: z.boolean().optional(),
    push: z.boolean(),
    triage: z.boolean().optional(),
    pull: z.boolean(),
  }).optional(),
  allow_rebase_merge: z.boolean().optional(),
  template_repository: nullablerepositorySchema.nullable().optional().describe("A repository on GitHub."),
  temp_clone_token: z.string().nullable().optional().describe("When present and non-empty, a temporary credential for read-only Git access to this repository.\nIt expires five minutes after generation and cannot be used to push changes.\nTreat this value as sensitive and avoid recording it in logs."),
  allow_squash_merge: z.boolean().optional(),
  allow_auto_merge: z.boolean().optional(),
  delete_branch_on_merge: z.boolean().optional(),
  allow_merge_commit: z.boolean().optional(),
  allow_update_branch: z.boolean().optional(),
  use_squash_pr_title_as_default: z.boolean().optional(),
  squash_merge_commit_title: z.enum(["PR_TITLE", "COMMIT_OR_PR_TITLE"]).optional().describe("The default value for a squash merge commit title:\n\n- `PR_TITLE` - default to the pull request's title.\n- `COMMIT_OR_PR_TITLE` - default to the commit's title (if only one commit) or the pull request's title (when more than one commit)."),
  squash_merge_commit_message: z.enum(["PR_BODY", "COMMIT_MESSAGES", "BLANK"]).optional().describe("The default value for a squash merge commit message:\n\n- `PR_BODY` - default to the pull request's body.\n- `COMMIT_MESSAGES` - default to the branch's commit messages.\n- `BLANK` - default to a blank commit message."),
  merge_commit_title: z.enum(["PR_TITLE", "MERGE_MESSAGE"]).optional().describe("The default value for a merge commit title.\n\n  - `PR_TITLE` - default to the pull request's title.\n  - `MERGE_MESSAGE` - default to the classic title for a merge message (e.g., Merge pull request #123 from branch-name)."),
  merge_commit_message: z.enum(["PR_BODY", "PR_TITLE", "BLANK"]).optional().describe("The default value for a merge commit message.\n\n- `PR_TITLE` - default to the pull request's title.\n- `PR_BODY` - default to the pull request's body.\n- `BLANK` - default to a blank commit message."),
  allow_forking: z.boolean().optional(),
  web_commit_signoff_required: z.boolean().optional(),
  subscribers_count: z.number().int(),
  network_count: z.number().int(),
  license: nullablelicensesimpleSchema.nullable().describe("License Simple"),
  organization: nullablesimpleuserSchema.nullable().optional().describe("A GitHub user."),
  parent: repositorySchema.optional().describe("A repository on GitHub."),
  source: repositorySchema.optional().describe("A repository on GitHub."),
  forks: z.number().int(),
  master_branch: z.string().optional(),
  open_issues: z.number().int(),
  watchers: z.number().int(),
  anonymous_access_enabled: z.boolean().optional().default(true).describe("Whether anonymous git access is allowed."),
  code_of_conduct: codeofconductsimpleSchema.optional().describe("Code of Conduct Simple"),
  security_and_analysis: securityandanalysisSchema.nullable().optional(),
  custom_properties: z.record(z.string(), z.json()).optional().describe("The custom properties that were defined for the repository. The keys are the custom property names, and the values are the corresponding custom property values."),
}).describe("Full Repository").meta({ id: 'fullrepository' })
export type fullrepository = z.infer<typeof fullrepositorySchema>

export const nullablecodespacemachineSchema = z.object({
  name: z.string().describe("The name of the machine."),
  display_name: z.string().describe("The display name of the machine includes cores, memory, and storage."),
  operating_system: z.string().describe("The operating system of the machine."),
  storage_in_bytes: z.number().int().describe("How much storage is available to the codespace."),
  memory_in_bytes: z.number().int().describe("How much memory is available to the codespace."),
  cpus: z.number().int().describe("How many cores are available to the codespace."),
  prebuild_availability: z.enum(["none", "ready", "in_progress"]).nullable().describe("Whether a prebuild is currently available when creating a codespace for this machine and repository. If a branch was not specified as a ref, the default branch will be assumed. Value will be \"null\" if prebuilds are not supported or prebuild availability could not be determined. Value will be \"none\" if no prebuild is available. Latest values \"ready\" and \"in_progress\" indicate the prebuild availability status."),
}).nullable().describe("A description of the machine powering a codespace.")
export type nullablecodespacemachine = z.infer<typeof nullablecodespacemachineSchema>

export const actorSchema = z.object({
  id: z.number().int(),
  login: z.string(),
  display_login: z.string().optional(),
  gravatar_id: z.string().nullable(),
  url: z.string().url(),
  avatar_url: z.string().url(),
}).describe("Actor")
export type actor = z.infer<typeof actorSchema>

const _eventSchema = z.object({
  id: z.string(),
  type: z.string().nullable(),
  actor: actorSchema.describe("Actor"),
  repo: z.object({
    id: z.number().int(),
    name: z.string(),
    url: z.string().url(),
  }),
  org: actorSchema.optional().describe("Actor"),
  payload: z.union([createeventSchema, deleteeventSchema, discussioneventSchema, issueseventSchema, issuecommenteventSchema, forkeventSchema, gollumeventSchema, membereventSchema, publiceventSchema, pusheventSchema, pullrequesteventSchema, pullrequestreviewcommenteventSchema, pullrequestrevieweventSchema, commitcommenteventSchema, releaseeventSchema, watcheventSchema]),
  public: z.boolean(),
  created_at: z.string().datetime().nullable(),
}).describe("Event").meta({ id: 'event' })

export const eventSchema: z.ZodType<any> = _eventSchema
export type event = z.infer<typeof eventSchema>
