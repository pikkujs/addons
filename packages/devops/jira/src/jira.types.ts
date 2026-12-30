import { z } from 'zod'

export const AvatarUrlsBeanSchema = z.object({
  "16x16": z.string().url().optional().describe("The URL of the item's 16x16 pixel avatar."),
  "24x24": z.string().url().optional().describe("The URL of the item's 24x24 pixel avatar."),
  "32x32": z.string().url().optional().describe("The URL of the item's 32x32 pixel avatar."),
  "48x48": z.string().url().optional().describe("The URL of the item's 48x48 pixel avatar."),
})
export type AvatarUrlsBean = z.infer<typeof AvatarUrlsBeanSchema>

export const UpdatedProjectCategorySchema = z.object({
  description: z.string().optional().describe("The name of the project category."),
  id: z.string().optional().describe("The ID of the project category."),
  name: z.string().optional().describe("The description of the project category."),
  self: z.string().optional().describe("The URL of the project category."),
}).describe("A project category.")
export type UpdatedProjectCategory = z.infer<typeof UpdatedProjectCategorySchema>

export const ProjectDetailsSchema = z.object({
  avatarUrls: AvatarUrlsBeanSchema.optional().describe("The URLs of the project's avatars."),
  id: z.string().optional().describe("The ID of the project."),
  key: z.string().optional().describe("The key of the project."),
  name: z.string().optional().describe("The name of the project."),
  projectCategory: UpdatedProjectCategorySchema.optional().describe("The category the project belongs to."),
  projectTypeKey: z.enum(["software", "service_desk", "business", "product_discovery"]).optional().describe("The [project type](https://confluence.atlassian.com/x/GwiiLQ#Jiraapplicationsoverview-Productfeaturesandprojecttypes) of the project."),
  self: z.string().optional().describe("The URL of the project details."),
  simplified: z.boolean().optional().describe("Whether or not the project is simplified."),
}).describe("Details about a project.")
export type ProjectDetails = z.infer<typeof ProjectDetailsSchema>

export const ScopeSchema = z.object({
  project: ProjectDetailsSchema.optional().describe("The project the item has scope in."),
  type: z.enum(["PROJECT", "TEMPLATE"]).optional().describe("The type of scope."),
}).describe("The projects the item is associated with. Indicated for items associated with [next-gen projects](https://confluence.atlassian.com/x/loMyO).")
export type Scope = z.infer<typeof ScopeSchema>

export const IssueTypeDetailsSchema = z.object({
  avatarId: z.number().int().optional().describe("The ID of the issue type's avatar."),
  description: z.string().optional().describe("The description of the issue type."),
  entityId: z.string().uuid().optional().describe("Unique ID for next-gen projects."),
  hierarchyLevel: z.number().int().optional().describe("Hierarchy level of the issue type."),
  iconUrl: z.string().optional().describe("The URL of the issue type's avatar."),
  id: z.string().optional().describe("The ID of the issue type."),
  name: z.string().optional().describe("The name of the issue type."),
  scope: ScopeSchema.optional().describe("Details of the next-gen projects the issue type is available in."),
  self: z.string().optional().describe("The URL of these issue type details."),
  subtask: z.boolean().optional().describe("Whether this issue type is used to create subtasks."),
}).describe("Details about an issue type.")
export type IssueTypeDetails = z.infer<typeof IssueTypeDetailsSchema>

export const ListWrapperCallbackApplicationRoleSchema = z.object({})
export type ListWrapperCallbackApplicationRole = z.infer<typeof ListWrapperCallbackApplicationRoleSchema>

export const GroupNameSchema = z.object({
  groupId: z.string().nullable().optional().describe("The ID of the group, which uniquely identifies the group across all Atlassian products. For example, *952d12c3-5b5b-4d04-bb32-44d383afc4b2*."),
  name: z.string().optional().describe("The name of group."),
  self: z.string().url().optional().describe("The URL for these group details."),
}).describe("Details about a group.")
export type GroupName = z.infer<typeof GroupNameSchema>

export const ApplicationRoleSchema = z.object({
  defaultGroups: z.array(z.string()).optional().describe("The groups that are granted default access for this application role. As a group's name can change, use of `defaultGroupsDetails` is recommended to identify a groups."),
  defaultGroupsDetails: z.array(GroupNameSchema).optional().describe("The groups that are granted default access for this application role."),
  defined: z.boolean().optional().describe("Deprecated."),
  groupDetails: z.array(GroupNameSchema).optional().describe("The groups associated with the application role."),
  groups: z.array(z.string()).optional().describe("The groups associated with the application role. As a group's name can change, use of `groupDetails` is recommended to identify a groups."),
  hasUnlimitedSeats: z.boolean().optional(),
  key: z.string().optional().describe("The key of the application role."),
  name: z.string().optional().describe("The display name of the application role."),
  numberOfSeats: z.number().int().optional().describe("The maximum count of users on your license."),
  platform: z.boolean().optional().describe("Indicates if the application role belongs to Jira platform (`jira-core`)."),
  remainingSeats: z.number().int().optional().describe("The count of users remaining on your license."),
  selectedByDefault: z.boolean().optional().describe("Determines whether this application role should be selected by default on user creation."),
  userCount: z.number().int().optional().describe("The number of users counting against your license."),
  userCountDescription: z.string().optional().describe("The [type of users](https://confluence.atlassian.com/x/lRW3Ng) being counted against your license."),
}).describe("Details of an application role.")
export type ApplicationRole = z.infer<typeof ApplicationRoleSchema>

export const SimpleListWrapperApplicationRoleSchema = z.object({
  callback: ListWrapperCallbackApplicationRoleSchema.optional(),
  items: z.array(ApplicationRoleSchema).optional(),
  "max-results": z.number().int().optional(),
  pagingCallback: ListWrapperCallbackApplicationRoleSchema.optional(),
  size: z.number().int().optional(),
})
export type SimpleListWrapperApplicationRole = z.infer<typeof SimpleListWrapperApplicationRoleSchema>

export const ListWrapperCallbackGroupNameSchema = z.object({})
export type ListWrapperCallbackGroupName = z.infer<typeof ListWrapperCallbackGroupNameSchema>

export const SimpleListWrapperGroupNameSchema = z.object({
  callback: ListWrapperCallbackGroupNameSchema.optional(),
  items: z.array(GroupNameSchema).optional(),
  "max-results": z.number().int().optional(),
  pagingCallback: ListWrapperCallbackGroupNameSchema.optional(),
  size: z.number().int().optional(),
})
export type SimpleListWrapperGroupName = z.infer<typeof SimpleListWrapperGroupNameSchema>

export const UserSchema = z.object({
  accountId: z.string().max(128).optional().describe("The account ID of the user, which uniquely identifies the user across all Atlassian products. For example, *5b10ac8d82e05b22cc7d4ef5*. Required in requests."),
  accountType: z.enum(["atlassian", "app", "customer", "unknown"]).optional().describe("The user account type. Can take the following values:\n\n *  `atlassian` regular Atlassian user account\n *  `app` system account used for Connect applications and OAuth to represent external systems\n *  `customer` Jira Service Desk account representing an external service desk"),
  active: z.boolean().optional().describe("Whether the user is active."),
  appType: z.string().optional().describe("The app type of the user account when accountType is 'app'. Can take the following values:\n\n *  `service` Service Account\n *  `agent` Rovo Agent Account\n *  `unknown` Unknown app type"),
  applicationRoles: SimpleListWrapperApplicationRoleSchema.optional().describe("The application roles the user is assigned to."),
  avatarUrls: AvatarUrlsBeanSchema.optional().describe("The avatars of the user."),
  displayName: z.string().optional().describe("The display name of the user. Depending on the user’s privacy setting, this may return an alternative value."),
  emailAddress: z.string().optional().describe("The email address of the user. Depending on the user’s privacy setting, this may be returned as null."),
  expand: z.string().optional().describe("Expand options that include additional user details in the response."),
  groups: SimpleListWrapperGroupNameSchema.optional().describe("The groups that the user belongs to."),
  guest: z.boolean().optional().describe("Whether the user is a guest."),
  key: z.string().optional().describe("This property is no longer available and will be removed from the documentation soon. See the [deprecation notice](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/) for details."),
  locale: z.string().optional().describe("The locale of the user. Depending on the user’s privacy setting, this may be returned as null."),
  name: z.string().optional().describe("This property is no longer available and will be removed from the documentation soon. See the [deprecation notice](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/) for details."),
  self: z.string().url().optional().describe("The URL of the user."),
  timeZone: z.string().optional().describe("The time zone specified in the user's profile. If the user's time zone is not visible to the current user (due to user's profile setting), or if a time zone has not been set, the instance's default time zone will be returned."),
}).describe("A user with details as permitted by the user's Atlassian Account privacy settings. However, be aware of these exceptions:\n\n *  User record deleted from Atlassian: This occurs as the result of a right to be forgotten request. In this case, `displayName` provides an indication and other parameters have default values or are blank (for example, email is blank).\n *  User record corrupted: This occurs as a results of events such as a server import and can only happen to deleted users. In this case, `accountId` returns *unknown* and all other parameters have fallback values.\n *  User record unavailable: This usually occurs due to an internal service outage. In this case, all parameters have fallback values.").meta({ id: 'User' })
export type User = z.infer<typeof UserSchema>

export const VersionIssuesStatusSchema = z.object({
  done: z.number().int().optional().describe("Count of issues with status *done*."),
  inProgress: z.number().int().optional().describe("Count of issues with status *in progress*."),
  toDo: z.number().int().optional().describe("Count of issues with status *to do*."),
  unmapped: z.number().int().optional().describe("Count of issues with a status other than *to do*, *in progress*, and *done*."),
}).describe("Counts of the number of issues in various statuses.")
export type VersionIssuesStatus = z.infer<typeof VersionIssuesStatusSchema>

export const VersionApproverSchema = z.object({
  accountId: z.string().optional().describe("The Atlassian account ID of the approver."),
  declineReason: z.string().optional().describe("A description of why the user is declining the approval."),
  description: z.string().optional().describe("A description of what the user is approving within the specified version."),
  status: z.string().optional().describe("The status of the approval, which can be *PENDING*, *APPROVED*, or *DECLINED*"),
}).describe("Contains details about a version approver.")
export type VersionApprover = z.infer<typeof VersionApproverSchema>

export const SimpleLinkSchema = z.object({
  href: z.string().optional(),
  iconClass: z.string().optional(),
  id: z.string().optional(),
  label: z.string().optional(),
  styleClass: z.string().optional(),
  title: z.string().optional(),
  weight: z.number().int().optional(),
}).describe("Details about the operations available in this version.")
export type SimpleLink = z.infer<typeof SimpleLinkSchema>

export const VersionSchema = z.object({
  approvers: z.array(VersionApproverSchema).optional().describe("If the expand option `approvers` is used, returns a list containing the approvers for this version."),
  archived: z.boolean().optional().describe("Indicates that the version is archived. Optional when creating or updating a version."),
  description: z.string().optional().describe("The description of the version. Optional when creating or updating a version. The maximum size is 16,384 bytes."),
  driver: z.string().optional().describe("The Atlassian account ID of the version driver. Optional when creating or updating a version. If the expand option `driver` is used, returns the Atlassian account ID of the driver."),
  expand: z.string().optional().describe("Use [expand](em>#expansion) to include additional information about version in the response. This parameter accepts a comma-separated list. Expand options include:\n\n *  `operations` Returns the list of operations available for this version.\n *  `issuesstatus` Returns the count of issues in this version for each of the status categories *to do*, *in progress*, *done*, and *unmapped*. The *unmapped* property contains a count of issues with a status other than *to do*, *in progress*, and *done*.\n *  `driver` Returns the Atlassian account ID of the version driver.\n *  `approvers` Returns a list containing approvers for this version.\n\nOptional for create and update."),
  id: z.string().optional().describe("The ID of the version."),
  issuesStatusForFixVersion: VersionIssuesStatusSchema.optional().describe("If the expand option `issuesstatus` is used, returns the count of issues in this version for each of the status categories *to do*, *in progress*, *done*, and *unmapped*. The *unmapped* property contains a count of issues with a status other than *to do*, *in progress*, and *done*."),
  moveUnfixedIssuesTo: z.string().url().optional().describe("The URL of the self link to the version to which all unfixed issues are moved when a version is released. Not applicable when creating a version. Optional when updating a version."),
  name: z.string().optional().describe("The unique name of the version. Required when creating a version. Optional when updating a version. The maximum length is 255 characters."),
  operations: z.array(SimpleLinkSchema).optional().describe("If the expand option `operations` is used, returns the list of operations available for this version."),
  overdue: z.boolean().optional().describe("Indicates that the version is overdue."),
  project: z.string().optional().describe("Deprecated. Use `projectId`."),
  projectId: z.number().int().optional().describe("The ID of the project to which this version is attached. Required when creating a version. Not applicable when updating a version."),
  releaseDate: z.string().date().optional().describe("The release date of the version. Expressed in ISO 8601 format (yyyy-mm-dd). Optional when creating or updating a version."),
  released: z.boolean().optional().describe("Indicates that the version is released. If the version is released a request to release again is ignored. Not applicable when creating a version. Optional when updating a version."),
  self: z.string().url().optional().describe("The URL of the version."),
  startDate: z.string().date().optional().describe("The start date of the version. Expressed in ISO 8601 format (yyyy-mm-dd). Optional when creating or updating a version."),
  userReleaseDate: z.string().optional().describe("The date on which work on this version is expected to finish, expressed in the instance's *Day/Month/Year Format* date format."),
  userStartDate: z.string().optional().describe("The date on which work on this version is expected to start, expressed in the instance's *Day/Month/Year Format* date format."),
}).describe("Details about a project version.")
export type Version = z.infer<typeof VersionSchema>

export const UserListSchema = z.object({
  "end-index": z.number().int().optional().describe("The index of the last item returned on the page."),
  items: z.array(UserSchema).optional().describe("The list of items."),
  "max-results": z.number().int().optional().describe("The maximum number of results that could be on the page."),
  size: z.number().int().optional().describe("The number of items on the page."),
  "start-index": z.number().int().optional().describe("The index of the first item returned on the page."),
}).describe("A paginated list of users sharing the filter. This includes users that are members of the groups or can browse the projects that the filter is shared with.").meta({ id: 'UserList' })
export type UserList = z.infer<typeof UserListSchema>

export const UserBeanAvatarUrlsSchema = z.object({
  "16x16": z.string().url().optional().describe("The URL of the user's 16x16 pixel avatar."),
  "24x24": z.string().url().optional().describe("The URL of the user's 24x24 pixel avatar."),
  "32x32": z.string().url().optional().describe("The URL of the user's 32x32 pixel avatar."),
  "48x48": z.string().url().optional().describe("The URL of the user's 48x48 pixel avatar."),
})
export type UserBeanAvatarUrls = z.infer<typeof UserBeanAvatarUrlsSchema>

export const UserBeanSchema = z.object({
  accountId: z.string().max(128).optional().describe("The account ID of the user, which uniquely identifies the user across all Atlassian products. For example, *5b10ac8d82e05b22cc7d4ef5*."),
  active: z.boolean().optional().describe("Whether the user is active."),
  avatarUrls: UserBeanAvatarUrlsSchema.optional().describe("The avatars of the user."),
  displayName: z.string().optional().describe("The display name of the user. Depending on the user’s privacy setting, this may return an alternative value."),
  key: z.string().optional().describe("This property is deprecated in favor of `accountId` because of privacy changes. See the [migration guide](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/) for details.  \nThe key of the user."),
  name: z.string().optional().describe("This property is deprecated in favor of `accountId` because of privacy changes. See the [migration guide](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/) for details.  \nThe username of the user."),
  self: z.string().url().optional().describe("The URL of the user."),
})
export type UserBean = z.infer<typeof UserBeanSchema>

export const SimplifiedHierarchyLevelSchema = z.object({
  aboveLevelId: z.number().int().optional().describe("The ID of the level above this one in the hierarchy. This property is deprecated, see [Change notice: Removing hierarchy level IDs from next-gen APIs](https://developer.atlassian.com/cloud/jira/platform/change-notice-removing-hierarchy-level-ids-from-next-gen-apis/)."),
  belowLevelId: z.number().int().optional().describe("The ID of the level below this one in the hierarchy. This property is deprecated, see [Change notice: Removing hierarchy level IDs from next-gen APIs](https://developer.atlassian.com/cloud/jira/platform/change-notice-removing-hierarchy-level-ids-from-next-gen-apis/)."),
  externalUuid: z.string().uuid().optional().describe("The external UUID of the hierarchy level. This property is deprecated, see [Change notice: Removing hierarchy level IDs from next-gen APIs](https://developer.atlassian.com/cloud/jira/platform/change-notice-removing-hierarchy-level-ids-from-next-gen-apis/)."),
  hierarchyLevelNumber: z.number().int().optional(),
  id: z.number().int().optional().describe("The ID of the hierarchy level. This property is deprecated, see [Change notice: Removing hierarchy level IDs from next-gen APIs](https://developer.atlassian.com/cloud/jira/platform/change-notice-removing-hierarchy-level-ids-from-next-gen-apis/)."),
  issueTypeIds: z.array(z.number().int()).optional().describe("The issue types available in this hierarchy level."),
  level: z.number().int().optional().describe("The level of this item in the hierarchy."),
  name: z.string().optional().describe("The name of this hierarchy level."),
  projectConfigurationId: z.number().int().optional().describe("The ID of the project configuration. This property is deprecated, see [Change oticen: Removing hierarchy level IDs from next-gen APIs](https://developer.atlassian.com/cloud/jira/platform/change-notice-removing-hierarchy-level-ids-from-next-gen-apis/)."),
})
export type SimplifiedHierarchyLevel = z.infer<typeof SimplifiedHierarchyLevelSchema>

export const ProjectComponentSchema = z.object({
  ari: z.string().optional().describe("Compass component's ID. Can't be updated. Not required for creating a Project Component."),
  assignee: UserSchema.optional().describe("The details of the user associated with `assigneeType`, if any. See `realAssignee` for details of the user assigned to issues created with this component."),
  assigneeType: z.enum(["PROJECT_DEFAULT", "COMPONENT_LEAD", "PROJECT_LEAD", "UNASSIGNED"]).optional().describe("The nominal user type used to determine the assignee for issues created with this component. See `realAssigneeType` for details on how the type of the user, and hence the user, assigned to issues is determined. Can take the following values:\n\n *  `PROJECT_LEAD` the assignee to any issues created with this component is nominally the lead for the project the component is in.\n *  `COMPONENT_LEAD` the assignee to any issues created with this component is nominally the lead for the component.\n *  `UNASSIGNED` an assignee is not set for issues created with this component.\n *  `PROJECT_DEFAULT` the assignee to any issues created with this component is nominally the default assignee for the project that the component is in.\n\nDefault value: `PROJECT_DEFAULT`.  \nOptional when creating or updating a component."),
  description: z.string().optional().describe("The description for the component. Optional when creating or updating a component."),
  id: z.string().optional().describe("The unique identifier for the component."),
  isAssigneeTypeValid: z.boolean().optional().describe("Whether a user is associated with `assigneeType`. For example, if the `assigneeType` is set to `COMPONENT_LEAD` but the component lead is not set, then `false` is returned."),
  lead: UserSchema.optional().describe("The user details for the component's lead user."),
  leadAccountId: z.string().max(128).optional().describe("The accountId of the component's lead user. The accountId uniquely identifies the user across all Atlassian products. For example, *5b10ac8d82e05b22cc7d4ef5*."),
  leadUserName: z.string().optional().describe("This property is no longer available and will be removed from the documentation soon. See the [deprecation notice](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/) for details."),
  metadata: z.record(z.string(), z.string()).optional().describe("Compass component's metadata. Can't be updated. Not required for creating a Project Component."),
  name: z.string().optional().describe("The unique name for the component in the project. Required when creating a component. Optional when updating a component. The maximum length is 255 characters."),
  project: z.string().optional().describe("The key of the project the component is assigned to. Required when creating a component. Can't be updated."),
  projectId: z.number().int().optional().describe("The ID of the project the component is assigned to."),
  realAssignee: UserSchema.optional().describe("The user assigned to issues created with this component, when `assigneeType` does not identify a valid assignee."),
  realAssigneeType: z.enum(["PROJECT_DEFAULT", "COMPONENT_LEAD", "PROJECT_LEAD", "UNASSIGNED"]).optional().describe("The type of the assignee that is assigned to issues created with this component, when an assignee cannot be set from the `assigneeType`. For example, `assigneeType` is set to `COMPONENT_LEAD` but no component lead is set. This property is set to one of the following values:\n\n *  `PROJECT_LEAD` when `assigneeType` is `PROJECT_LEAD` and the project lead has permission to be assigned issues in the project that the component is in.\n *  `COMPONENT_LEAD` when `assignee`Type is `COMPONENT_LEAD` and the component lead has permission to be assigned issues in the project that the component is in.\n *  `UNASSIGNED` when `assigneeType` is `UNASSIGNED` and Jira is configured to allow unassigned issues.\n *  `PROJECT_DEFAULT` when none of the preceding cases are true."),
  self: z.string().url().optional().describe("The URL of the component."),
}).describe("Details about a project component.").meta({ id: 'ProjectComponent' })
export type ProjectComponent = z.infer<typeof ProjectComponentSchema>

export const ProjectInsightSchema = z.object({
  lastIssueUpdateTime: z.string().datetime().optional().describe("The last issue update time."),
  totalIssueCount: z.number().int().optional().describe("Total issue count."),
}).describe("Additional details about a project.")
export type ProjectInsight = z.infer<typeof ProjectInsightSchema>

export const HierarchySchema = z.object({
  baseLevelId: z.number().int().optional().describe("The ID of the base level. This property is deprecated, see [Change notice: Removing hierarchy level IDs from next-gen APIs](https://developer.atlassian.com/cloud/jira/platform/change-notice-removing-hierarchy-level-ids-from-next-gen-apis/)."),
  levels: z.array(SimplifiedHierarchyLevelSchema).optional().describe("Details about the hierarchy level."),
}).describe("The project issue type hierarchy.")
export type Hierarchy = z.infer<typeof HierarchySchema>

export const ProjectLandingPageInfoSchema = z.object({
  attributes: z.record(z.string(), z.string()).optional(),
  boardId: z.number().int().optional(),
  boardName: z.string().optional(),
  projectKey: z.string().optional(),
  projectType: z.string().optional(),
  queueCategory: z.string().optional(),
  queueId: z.number().int().optional(),
  queueName: z.string().optional(),
  simpleBoard: z.boolean().optional(),
  simplified: z.boolean().optional(),
  url: z.string().optional(),
})
export type ProjectLandingPageInfo = z.infer<typeof ProjectLandingPageInfoSchema>

export const ProjectPermissionsSchema = z.object({
  canEdit: z.boolean().optional().describe("Whether the logged user can edit the project."),
}).describe("Permissions which a user has on a project.")
export type ProjectPermissions = z.infer<typeof ProjectPermissionsSchema>

export const ProjectCategorySchema = z.object({
  description: z.string().optional().describe("The description of the project category."),
  id: z.string().optional().describe("The ID of the project category."),
  name: z.string().optional().describe("The name of the project category. Required on create, optional on update."),
  self: z.string().url().optional().describe("The URL of the project category."),
}).describe("A project category.")
export type ProjectCategory = z.infer<typeof ProjectCategorySchema>

export const ProjectSchema = z.object({
  archived: z.boolean().optional().describe("Whether the project is archived."),
  archivedBy: UserSchema.optional().describe("The user who archived the project."),
  archivedDate: z.string().datetime().optional().describe("The date when the project was archived."),
  assigneeType: z.enum(["PROJECT_LEAD", "UNASSIGNED"]).optional().describe("The default assignee when creating issues for this project."),
  avatarUrls: AvatarUrlsBeanSchema.optional().describe("The URLs of the project's avatars."),
  components: z.array(ProjectComponentSchema).optional().describe("List of the components contained in the project."),
  deleted: z.boolean().optional().describe("Whether the project is marked as deleted."),
  deletedBy: UserSchema.optional().describe("The user who marked the project as deleted."),
  deletedDate: z.string().datetime().optional().describe("The date when the project was marked as deleted."),
  description: z.string().optional().describe("A brief description of the project."),
  email: z.string().optional().describe("An email address associated with the project."),
  expand: z.string().optional().describe("Expand options that include additional project details in the response."),
  favourite: z.boolean().optional().describe("Whether the project is selected as a favorite."),
  id: z.string().optional().describe("The ID of the project."),
  insight: ProjectInsightSchema.optional().describe("Insights about the project."),
  isPrivate: z.boolean().optional().describe("Whether the project is private from the user's perspective. This means the user can't see the project or any associated issues."),
  issueTypeHierarchy: HierarchySchema.optional().describe("The issue type hierarchy for the project."),
  issueTypes: z.array(IssueTypeDetailsSchema).optional().describe("List of the issue types available in the project."),
  key: z.string().optional().describe("The key of the project."),
  landingPageInfo: ProjectLandingPageInfoSchema.optional().describe("The project landing page info."),
  lead: UserSchema.optional().describe("The username of the project lead."),
  name: z.string().optional().describe("The name of the project."),
  permissions: ProjectPermissionsSchema.optional().describe("User permissions on the project"),
  projectCategory: ProjectCategorySchema.optional().describe("The category the project belongs to."),
  projectTypeKey: z.enum(["software", "service_desk", "business", "product_discovery"]).optional().describe("The [project type](https://confluence.atlassian.com/x/GwiiLQ#Jiraapplicationsoverview-Productfeaturesandprojecttypes) of the project."),
  properties: z.record(z.string(), z.json()).optional().describe("Map of project properties. Only the properties named in the request's properties query parameter are returned, so this is an empty object when that parameter is omitted."),
  retentionTillDate: z.string().datetime().optional().describe("The date when the project is deleted permanently."),
  roles: z.record(z.string(), z.string().url()).optional().describe("The name and self URL for each role defined in the project. For more information, see [Create project role](#api-rest-api-3-role-post)."),
  self: z.string().url().optional().describe("The URL of the project details."),
  simplified: z.boolean().optional().describe("Whether the project is simplified."),
  style: z.enum(["classic", "next-gen"]).optional().describe("The type of the project."),
  url: z.string().optional().describe("A link to information about this project, such as project documentation."),
  uuid: z.string().uuid().optional().describe("Unique ID for next-gen projects."),
  versions: z.array(VersionSchema).optional().describe("The versions defined in the project. For more information, see [Create version](#api-rest-api-3-version-post)."),
}).describe("Details about a project.").meta({ id: 'Project' })
export type Project = z.infer<typeof ProjectSchema>

export const ProjectRoleGroupSchema = z.object({
  displayName: z.string().optional().describe("The display name of the group."),
  groupId: z.string().optional().describe("The ID of the group."),
  name: z.string().optional().describe("The name of the group. As a group's name can change, use of `groupId` is recommended to identify the group."),
}).describe("Details of the group associated with the role.")
export type ProjectRoleGroup = z.infer<typeof ProjectRoleGroupSchema>

export const ProjectRoleUserSchema = z.object({
  accountId: z.string().max(128).optional().describe("The account ID of the user, which uniquely identifies the user across all Atlassian products. For example, *5b10ac8d82e05b22cc7d4ef5*. Returns *unknown* if the record is deleted and corrupted, for example, as the result of a server import."),
}).describe("Details of the user associated with the role.")
export type ProjectRoleUser = z.infer<typeof ProjectRoleUserSchema>

export const RoleActorSchema = z.object({
  actorGroup: ProjectRoleGroupSchema.optional(),
  actorUser: ProjectRoleUserSchema.optional(),
  avatarUrl: z.string().url().optional().describe("The avatar of the role actor."),
  displayName: z.string().optional().describe("The display name of the role actor. For users, depending on the user’s privacy setting, this may return an alternative value for the user's name."),
  id: z.number().int().optional().describe("The ID of the role actor."),
  name: z.string().optional().describe("This property is no longer available and will be removed from the documentation soon. See the [deprecation notice](https://developer.atlassian.com/cloud/jira/platform/deprecation-notice-user-privacy-api-migration-guide/) for details."),
  type: z.enum(["atlassian-group-role-actor", "atlassian-user-role-actor"]).optional().describe("The type of role actor."),
}).describe("Details about a user assigned to a project role.")
export type RoleActor = z.infer<typeof RoleActorSchema>

export const ProjectRoleSchema = z.object({
  actors: z.array(RoleActorSchema).optional().describe("The list of users who act in this role."),
  admin: z.boolean().optional().describe("Whether this role is the admin role for the project."),
  currentUserRole: z.boolean().optional().describe("Whether the calling user is part of this role."),
  default: z.boolean().optional().describe("Whether this role is the default role for the project"),
  description: z.string().optional().describe("The description of the project role."),
  id: z.number().int().optional().describe("The ID of the project role."),
  name: z.string().optional().describe("The name of the project role."),
  roleConfigurable: z.boolean().optional().describe("Whether the roles are configurable for this project."),
  scope: ScopeSchema.optional().describe("The scope of the role. Indicated for roles associated with [next-gen projects](https://confluence.atlassian.com/x/loMyO)."),
  self: z.string().url().optional().describe("The URL the project role details."),
  translatedName: z.string().optional().describe("The translated name of the project role."),
}).describe("Details about the roles in a project.")
export type ProjectRole = z.infer<typeof ProjectRoleSchema>

export const SharePermissionSchema = z.object({
  group: GroupNameSchema.optional().describe("The group that the filter is shared with. For a request, specify the `groupId` or `name` property for the group. As a group's name can change, use of `groupId` is recommended."),
  id: z.number().int().optional().describe("The unique identifier of the share permission."),
  project: ProjectSchema.optional().describe("The project that the filter is shared with. This is similar to the project object returned by [Get project](#api-rest-api-3-project-projectIdOrKey-get) but it contains a subset of the properties, which are: `self`, `id`, `key`, `assigneeType`, `name`, `roles`, `avatarUrls`, `projectType`, `simplified`.  \nFor a request, specify the `id` for the project."),
  role: ProjectRoleSchema.optional().describe("The project role that the filter is shared with.  \nFor a request, specify the `id` for the role. You must also specify the `project` object and `id` for the project that the role is in."),
  type: z.enum(["user", "group", "project", "projectRole", "global", "loggedin", "authenticated", "project-unknown"]).describe("The type of share permission:\n\n *  `user` Shared with a user.\n *  `group` Shared with a group. If set in a request, then specify `sharePermission.group` as well.\n *  `project` Shared with a project. If set in a request, then specify `sharePermission.project` as well.\n *  `projectRole` Share with a project role in a project. This value is not returned in responses. It is used in requests, where it needs to be specify with `projectId` and `projectRoleId`.\n *  `global` Shared globally. If set in a request, no other `sharePermission` properties need to be specified.\n *  `loggedin` Shared with all logged-in users. Note: This value is set in a request by specifying `authenticated` as the `type`.\n *  `project-unknown` Shared with a project that the user does not have access to. Cannot be set in a request."),
  user: UserBeanSchema.optional().describe("The user account ID that the filter is shared with. For a request, specify the `accountId` property for the user."),
}).describe("Details of a share permission for the filter.").meta({ id: 'SharePermission' })
export type SharePermission = z.infer<typeof SharePermissionSchema>

export const PageBeanProjectSchema = z.object({
  isLast: z.boolean().optional().describe("Whether this is the last page."),
  maxResults: z.number().int().optional().describe("The maximum number of items that could be returned."),
  nextPage: z.string().url().optional().describe("If there is another page of results, the URL of the next page."),
  self: z.string().url().optional().describe("The URL of the page."),
  startAt: z.number().int().optional().describe("The index of the first item returned."),
  total: z.number().int().optional().describe("The number of items returned."),
  values: z.array(ProjectSchema).optional().describe("The list of items."),
}).describe("A page of items.").meta({ id: 'PageBeanProject' })
export type PageBeanProject = z.infer<typeof PageBeanProjectSchema>

export const FilterSubscriptionSchema = z.object({
  group: GroupNameSchema.optional().describe("The group subscribing to filter."),
  id: z.number().int().optional().describe("The ID of the filter subscription."),
  user: UserSchema.optional().describe("The user subscribing to filter."),
}).describe("Details of a user or group subscribing to a filter.").meta({ id: 'FilterSubscription' })
export type FilterSubscription = z.infer<typeof FilterSubscriptionSchema>

export const FilterSubscriptionsListSchema = z.object({
  "end-index": z.number().int().optional().describe("The index of the last item returned on the page."),
  items: z.array(FilterSubscriptionSchema).optional().describe("The list of items."),
  "max-results": z.number().int().optional().describe("The maximum number of results that could be on the page."),
  size: z.number().int().optional().describe("The number of items on the page."),
  "start-index": z.number().int().optional().describe("The index of the first item returned on the page."),
}).describe("A paginated list of subscriptions to a filter.").meta({ id: 'FilterSubscriptionsList' })
export type FilterSubscriptionsList = z.infer<typeof FilterSubscriptionsListSchema>

const _FilterSchema = z.object({
  approximateLastUsed: z.string().datetime().optional().describe("\\[Experimental\\] Approximate last used time. Returns the date and time when the filter was last used. Returns `null` if the filter hasn't been used after tracking was enabled. For performance reasons, timestamps aren't updated in real time and therefore may not be exactly accurate."),
  description: z.string().optional().describe("A description of the filter."),
  editPermissions: z.array(SharePermissionSchema).optional().describe("The groups and projects that can edit the filter."),
  favourite: z.boolean().optional().describe("Whether the filter is selected as a favorite."),
  favouritedCount: z.number().int().optional().describe("The count of how many users have selected this filter as a favorite, including the filter owner."),
  id: z.string().optional().describe("The unique identifier for the filter."),
  jql: z.string().optional().describe("The JQL query for the filter. For example, *project = SSP AND issuetype = Bug*."),
  name: z.string().describe("The name of the filter. Must be unique."),
  owner: UserSchema.optional().describe("The user who owns the filter. This is defaulted to the creator of the filter, however Jira administrators can change the owner of a shared filter in the admin settings."),
  searchUrl: z.string().url().optional().describe("A URL to view the filter results in Jira, using the [Search for issues using JQL](#api-rest-api-3-filter-search-get) operation with the filter's JQL string to return the filter results. For example, *https://your-domain.atlassian.net/rest/api/3/search?jql=project+%3D+SSP+AND+issuetype+%3D+Bug*."),
  self: z.string().url().optional().describe("The URL of the filter."),
  sharePermissions: z.array(SharePermissionSchema).optional().describe("The groups and projects that the filter is shared with."),
  sharedUsers: UserListSchema.optional().describe("A paginated list of the users that the filter is shared with. This includes users that are members of the groups or can browse the projects that the filter is shared with."),
  subscriptions: FilterSubscriptionsListSchema.optional().describe("A paginated list of the users that are subscribed to the filter."),
  viewUrl: z.string().url().optional().describe("A URL to view the filter results in Jira, using the ID of the filter. For example, *https://your-domain.atlassian.net/issues/?filter=10100*."),
}).describe("Details about a filter.").meta({ id: 'Filter' })

export const FilterSchema: z.ZodType<any> = _FilterSchema
export type Filter = z.infer<typeof FilterSchema>

const _DashboardSchema = z.object({
  automaticRefreshMs: z.number().int().optional().describe("The automatic refresh interval for the dashboard in milliseconds."),
  description: z.string().optional(),
  editPermissions: z.array(SharePermissionSchema).optional().describe("The details of any edit share permissions for the dashboard."),
  id: z.string().optional().describe("The ID of the dashboard."),
  isFavourite: z.boolean().optional().describe("Whether the dashboard is selected as a favorite by the user."),
  isWritable: z.boolean().optional().describe("Whether the current user has permission to edit the dashboard."),
  name: z.string().optional().describe("The name of the dashboard."),
  owner: UserBeanSchema.optional().describe("The owner of the dashboard."),
  popularity: z.number().int().optional().describe("The number of users who have this dashboard as a favorite."),
  rank: z.number().int().optional().describe("The rank of this dashboard."),
  self: z.string().url().optional().describe("The URL of these dashboard details."),
  sharePermissions: z.array(SharePermissionSchema).optional().describe("The details of any view share permissions for the dashboard."),
  systemDashboard: z.boolean().optional().describe("Whether the current dashboard is system dashboard."),
  view: z.string().optional().describe("The URL of the dashboard."),
}).describe("Details of a dashboard.").meta({ id: 'Dashboard' })

export const DashboardSchema: z.ZodType<any> = _DashboardSchema
export type Dashboard = z.infer<typeof DashboardSchema>
