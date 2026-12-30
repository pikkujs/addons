# @pikku/addon-nocodb

NocoDB integration for Pikku.

## Use it

```bash
bun add @pikku/addon-nocodb
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'nocodb', package: '@pikku/addon-nocodb' })
```

## Variables

- `NOCODB_BASE_URL` — The base URL for the NocoDB API.

## Credentials

Each user connects their own.

- `nocodb` — NocoDB integration for Pikku.

## Shared credentials

Connected once for the whole app.

- `nocodbWebhookSecret` — The value of a header added to the NocoDB webhook as X-Webhook-Token.

## Functions

<details>
<summary>All 277 functions</summary>

- `actionTriggerButton` — Trigger a button action.
- `aiCompletion` — AI Completion.
- `aiDataExtract` — Extract AI data from the input.
- `aiDataFill` — Fill AI data for specified rows.
- `aiDataGenerate` — Generate AI data for specified rows.
- `aiSchemaCreate` — AI Schema.
- `aiSchema` — AI Schema.
- `aiUtils` — AI Utils.
- `apiTokenCreate` — Create API Token in a base.
- `apiTokenDelete` — Delete the given API Token in base.
- `apiTokenList` — List API Tokens in the given base.
- `authBaseUserAdd` — Create a user and add it to the given base.
- `authBaseUserList` — List all users in the given base.
- `authBaseUserRemove` — Delete a given user in a given base. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `authBaseUserResendInvite` — Resend Invitation to a specific user.
- `authBaseUserUpdate` — Update a given user in a given base. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `authEmailValidate` — Api for verifying email where token need to be passed which is shared to user email.
- `authMe` — Returns authenticated user info.
- `authPasswordChange` — Change password of authenticated user with a new one.
- `authPasswordForgot` — Emails user with a reset url.
- `authPasswordResetTokenValidate` — Validate password reset url token.
- `authPasswordReset` — Update user password to new by using reset token.
- `authSignin` — Authenticate existing user with their email and password. Successful login will return a JWT access-token.
- `authSignout` — Clear refresh token from the database and cookie.
- `authSignup` — Create a new user with provided email and password and first user is marked as super admin.
- `authTokenRefresh` — Creates a new refresh token and JWT auth token for the user. The refresh token is sent as a cookie, while the JWT auth token is included in the response body.
- `authorize` — Handle OAuth authorization request with user approval/denial.
- `baseCost` — Calculate the Base Cost.
- `baseCreate` — Create a new base.
- `baseDelete` — Delete the given base.
- `baseDuplicateShared` — Duplicate a shared base.
- `baseDuplicate` — Duplicate a base.
- `baseHasEmptyOrNullFilters` — Check if a base contains empty and null filters. Used in `Show NULL and EMPTY in Filter` in Base Setting.
- `baseList` — List all base meta data.
- `baseMetaDiffGet` — Get the meta data difference between NC_DB and external data sources.
- `baseMetaDiffSync` — Synchronise the meta data difference between NC_DB and external data sources.
- `baseMetaGet` — Get info such as node version, arch, platform, is docker, rootdb and package version of a given base.
- `baseModelVisibilityList` — Hide / show views based on user role.
- `baseModelVisibilitySet` — Hide / show views based on user role.
- `baseRead` — Get the info of a given base.
- `baseSharedBaseCreate` — Create Base Shared Base.
- `baseSharedBaseDisable` — Delete Base Shared Base.
- `baseSharedBaseGet` — Get Base Shared Base.
- `baseSharedBaseUpdate` — Update Base Shared Base.
- `baseSourceDuplicate` — Duplicate a base.
- `baseUpdate` — Update the given base.
- `baseUserMetaUpdate`
- `dbCalendarViewRowCount` — Get the count of table view rows grouped by the dates.
- `dbCalendarViewRowList` — List all rows in Calendar View of a Table.
- `dbDataTableAggregate` — Read aggregated data from a given table.
- `dbDataTableBulkAggregate` — Read bulk aggregated data from a given table with given filters.
- `dbDataTableBulkGroupList` — Read bulk group data from a given table with given filters.
- `dbDataTableBulkList` — Read bulk data from a given table with given filters.
- `dbDataTableRowAttachmentDownload` — Download attachment from a given row.
- `dbDataTableRowCount` — Count of rows in a given table.
- `dbDataTableRowCreate` — Create a new row in a given table and base.
- `dbDataTableRowDelete` — Create a new row in a given table and base.
- `dbDataTableRowList` — List all table rows in a given table.
- `dbDataTableRowMove` — Move the table row to new position.
- `dbDataTableRowNestedLink` — Create a link with the row.
- `dbDataTableRowNestedListCopyPasteOrDeleteAll` — Copy links from the one cell and paste them into another cell or delete all records from cell.
- `dbDataTableRowNestedList` — Linked rows in a given Links/LinkToAnotherRecord column.
- `dbDataTableRowNestedUnlink` — Create a new row in a given table and base.
- `dbDataTableRowRead` — Get table row in a given table.
- `dbDataTableRowUpdate` — Create a new row in a given table and base.
- `dbLinksTableRead` — Read the table metadata by linked column ID and table ID.
- `dbTableColumnBulk` — Bulk create-update-delete columns.
- `dbTableColumnCreate` — Create a new column in a given Table.
- `dbTableColumnDelete` — Delete the existing column by the given column ID.
- `dbTableColumnGet` — Get the existing column by the given column ID.
- `dbTableColumnHash` — Get columns hash for table.
- `dbTableColumnPrimaryColumnSet` — Set a primary value on a given column.
- `dbTableColumnUpdate` — Update the existing column by the given column ID.
- `dbTableCreate` — Create a new table in a given base.
- `dbTableDelete` — Delete the table meta data by the given table ID.
- `dbTableDuplicate` — Duplicate a table.
- `dbTableFilterChildrenRead` — Get Filter Group Children of a given group ID.
- `dbTableFilterCreate` — Update the filter data in a given View.
- `dbTableFilterDelete` — Delete the filter data with a given Filter ID.
- `dbTableFilterGet` — Get the filter data with a given Filter ID.
- `dbTableFilterRead` — Get the filter data in a given View.
- `dbTableFilterUpdate` — Update the filter data with a given Filter ID.
- `dbTableList` — List all tables in a given base.
- `dbTableRead` — Read the table meta data by the given table ID.
- `dbTableReorder` — Update the order of the given Table.
- `dbTableRowBulkCreate` — Bulk insert table rows in one go.
- `dbTableRowBulkDeleteAll` — Bulk Delete all Table Rows if the condition is true.
- `dbTableRowBulkDelete` — Bulk Delete Table Rows by given IDs.
- `dbTableRowBulkUpdateAll` — Bulk Update all Table Rows if the condition is true.
- `dbTableRowBulkUpdate` — Bulk Update Table Rows by given IDs.
- `dbTableRowBulkUpsert` — Bulk upsert table rows in one go.
- `dbTableRowCreate` — Create a new row in a given table and base.
- `dbTableRowDelete` — Delete the Table Row.
- `dbTableRowExist` — Check row with provided primary key exists or not.
- `dbTableRowFindOne` — Return the first result of the target Table Row.
- `dbTableRowGroupByCount` — Get the number of groups by the given query.
- `dbTableRowGroupBy` — Get the result grouped by the given query.
- `dbTableRowGroupedDataList` — Get the grouped data By Column ID. Used in Kanban View.
- `dbTableRowList` — List all table rows in a given table and base.
- `dbTableRowNestedAdd` — Create a new nested relations row.
- `dbTableRowNestedChildrenExcludedList` — Get the table rows but exculding the current record's children and parent.
- `dbTableRowNestedList` — List all nested relations rows.
- `dbTableRowNestedRemove` — Delete a new nested relations row.
- `dbTableRowRead` — Get the Table Row by Row ID.
- `dbTableRowUpdate` — Update the Table Row.
- `dbTableSortCreate` — Update the sort data in a given View.
- `dbTableSortDelete` — Delete the sort data by Sort ID.
- `dbTableSortGet` — Get the sort data by Sort ID.
- `dbTableSortList` — List all the sort data in a given View.
- `dbTableSortUpdate` — Update the sort data by Sort ID.
- `dbTableUpdate` — Update the table meta data by the given table ID.
- `dbTableWebhookCreate` — Create a hook in the given table.
- `dbTableWebhookDelete` — Delete the exsiting hook by its ID.
- `dbTableWebhookFilterCreate` — Create filter(s) in a given Hook.
- `dbTableWebhookFilterRead` — Get the filter data in a given Hook.
- `dbTableWebhookList` — List all hook records in the given Table.
- `dbTableWebhookLogsList` — List the log data in a given Hook.
- `dbTableWebhookSamplePayloadGet` — Get the sample hook payload.
- `dbTableWebhookTest` — Test the hook in the given Table.
- `dbTableWebhookTrigger` — Trigger the manual WebHook.
- `dbTableWebhookUpdate` — Update the exsiting hook by its ID.
- `dbViewCalendarCreate` — Create a new Calendar View.
- `dbViewCalendarRead` — Get the Calendar View data by Calendar ID.
- `dbViewCalendarUpdate` — Update the Calendar View data with Calendar ID.
- `dbViewColumnCreate` — Create a new column in a given View.
- `dbViewColumnList` — List all columns by ViewID.
- `dbViewColumnUpdate` — Update a column in a View.
- `dbViewDelete` — Delete the view with the given view Id.
- `dbViewFormColumnUpdate` — Update the form column(s) by Form View Column ID.
- `dbViewFormCreate` — Create a new form view in a given Table.
- `dbViewFormRead` — Get the form data by Form ID.
- `dbViewFormUpdate` — Update the form data by Form ID.
- `dbViewGalleryCreate`
- `dbViewGalleryRead` — Get the Gallery View data with Gallery ID.
- `dbViewGalleryUpdate` — Update the Gallery View data with Gallery ID.
- `dbViewGridColumnUpdate` — Update grid column(s) in the given Grid.
- `dbViewGridColumnsList` — List all columns in the given Grid.
- `dbViewGridCreate` — Create a new grid view in a given Table.
- `dbViewGridUpdate` — Update Grid View.
- `dbViewHideAllColumn` — Hide All Columns in a given View.
- `dbViewKanbanCreate` — Create a new Kanban View.
- `dbViewKanbanRead` — Get the Kanban View data by Kanban ID.
- `dbViewKanbanUpdate` — Update the Kanban View data with Kanban ID.
- `dbViewList` — List all views in a given Table.
- `dbViewMapCreate` — Create a new Map View.
- `dbViewMapRead` — Get the Map View data by Map ID.
- `dbViewMapUpdate` — Update the Map View data by Map ID.
- `dbViewRowCount` — Count how many rows in the given Table View.
- `dbViewRowCreate` — Create a new row in the given Table View.
- `dbViewRowDelete` — Delete the target Table View Row.
- `dbViewRowExist` — Check row with provided primary key exists or not.
- `dbViewRowFindOne` — Return the first result of table view rows with the given query.
- `dbViewRowGroupByCount` — Get the table view rows grouped by count the given query.
- `dbViewRowGroupBy` — Get the table view rows grouped by the given query.
- `dbViewRowGroupedDataList` — Get the grouped data By Column ID. Used in Kanban View.
- `dbViewRowList` — List all table view rows.
- `dbViewRowRead` — Get the target Table View Row.
- `dbViewRowUpdate` — Update the target Table View Row.
- `dbViewShareCreate` — Create a shared view in a given View..
- `dbViewShareDelete` — Delete a shared view in a given View.
- `dbViewShareList` — List all shared views in a given Table.
- `dbViewShareUpdate` — Update a shared view in a given View..
- `dbViewShowAllColumn` — Show All Columns in a given View.
- `dbViewUpdate` — Update the view with the given view Id.
- `deleteViewRowColor` — Delete the row color info from view.
- `duplicateColumn` — Duplicate a column.
- `exportData` — Trigger export as job.
- `extensionsCreate` — Create a new extension for a given base.
- `extensionsDelete` — Delete extension.
- `extensionsList` — Get all extensions for a given base.
- `extensionsRead` — Get extension details.
- `extensionsUpdate` — Update extension details.
- `getApiV2PublicOauthClient` — Retrieve public information about an OAuth client for authorization display.
- `getViewRowColor` — Get the row color info from view.
- `integrationCreate` — Create integration.
- `integrationDelete` — Delete integration.
- `integrationList` — List integrations.
- `integrationRead` — Read integration.
- `integrationSetDefault` — Set integration as category default.
- `integrationStore` — Store integration.
- `integrationUpdate` — Update integration.
- `integrationsEndpoint` — Call exposed integration endpoint.
- `integrationsInfo` — Get info for integration.
- `integrationsList` — List available integrations.
- `internalGetOperation` — Trigger an internal operation.
- `internalPostOperation` — Trigger an internal operation.
- `jobsList` — Get list of jobs for a given base for the user.
- `jobsListen` — Listen for job events.
- `nocodbWebhookReceive` — Read a NocoDB webhook into trigger events.
- `notificationDelete` — Delete notification.
- `notificationList` — List notifications.
- `notificationMarkAllAsRead` — Mark all notifications as read.
- `notificationPoll` — Poll notifications.
- `notificationUpdate` — Notificattion update.
- `orgAppSettingsGet` — Get the application settings. Exclusive for super admin.
- `orgAppSettingsSet` — Update the application settings. Exclusive for super admin.
- `orgLicenseGet` — Get the application license key. Exclusive for super admin.
- `orgLicenseSet` — Set the application license key. Exclusive for super admin.
- `orgTokensCreate` — Creat an organisation API token. Access with API tokens will be blocked.
- `orgTokensDelete` — Delete an organisation API token. Access with API tokens will be blocked.
- `orgTokensList` — List all organisation API tokens. Access with API tokens will be blocked.
- `orgUsersAdd` — Create an organisation user. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `orgUsersDelete` — Delete an organisation user by User ID. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `orgUsersFollowerCreate` — Create Organisation User Follower Relationship (Follow).
- `orgUsersFollowerDelete` — Delete Organisation User Follower Relationship (Unfollow).
- `orgUsersFollowerList` — List Organisation User Followers.
- `orgUsersFollowingList` — List Organisation User Following.
- `orgUsersGeneratePasswordResetToken` — Generate Password Reset Token for Organisation User. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `orgUsersGetByUsername` — Organisation User GetByUsername.
- `orgUsersIsFollowing` — Check if Organisation User is following someone.
- `orgUsersList` — List all organisation users. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `orgUsersProfileCreate` — Create Organisation User Profile.
- `orgUsersProfileGet` — Get Organisation User Profile.
- `orgUsersProfileUpdate` — Update Organisation User Profile.
- `orgUsersResendInvite` — Resend Invitation to a specific user. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `orgUsersUpdate` — Update an organisation user by User ID. Exclusive for Super Admin. Access with API Tokens will be blocked.
- `pluginList` — List all plugins.
- `pluginRead` — Get the plugin data by ID.
- `pluginStatus` — Check plugin is active or not.
- `pluginTest` — Test if the plugin is working with the given configurations.
- `pluginUpdate` — Update the plugin data by ID.
- `pluginWebhookList` — List all webhook plugins.
- `publicDataAttachmentDownload` — Download attachment from a shared view.
- `publicDataCalendarRowCount`
- `publicDataCalendarRowList` — List all rows in Calendar View of a Table.
- `publicDataCreate` — Create a new row for the target shared view.
- `publicDataGroupByCount` — Get the number of groups by the given query.
- `publicDataGroupBy` — List all shared view rows grouped by a column.
- `publicDataList` — List all shared view rows.
- `publicDataNestedList` — List all nested list data in a given shared view.
- `publicDataRelationList` — List Nested Data Relation.
- `publicDataTableAggregate` — Read aggregated data from a given table.
- `publicDataTableBulkAggregate` — Read bulk aggregated data from a given table with provided filters.
- `publicDataTableBulkDataList` — Read bulk data from a given table with provided filters.
- `publicDataTableBulkGroup` — Read bulk group data from a given table with provided filters.
- `publicDbViewRowCount` — Count how many rows in the given Table View.
- `publicExportData` — Trigger export as job.
- `publicGroupedDataList` — List Shared View Grouped Data.
- `publicSharedBaseGet` — Get Share Source Meta.
- `publicSharedErdMetaGet`
- `publicSharedViewMetaGet` — Get Share View Meta.
- `sourceCreate` — Create a new source on a given base.
- `sourceDelete` — Delete the source details of a given base.
- `sourceDisableShareErd`
- `sourceList` — Get base source list.
- `sourceMetaDiffGet` — Get the meta data difference between NC_DB and external data sources in a given Source.
- `sourceMetaDiffSync` — Synchronise the meta data difference between NC_DB and external data sources in a given Source.
- `sourceRead` — Get the source details of a given base.
- `sourceShareErd`
- `sourceUpdate` — Update the source details of a given base.
- `storageUploadByUrl` — Upload attachment by URL. Used in Airtable Migration.
- `storageUpload` — Upload attachment.
- `tableCreate` — Create a new table in a given Base and Source.
- `tableList` — List all tables in a given Base and Source.
- `userProfileUpdate` — Update User Profile.
- `utilsAggregatedMetaInfo` — Get Aggregated Meta Info such as tableCount, dbViewCount, viewCount and etc.
- `utilsAppHealth` — Get Application Health Status.
- `utilsAppInfo` — Get the application info such as authType, defaultLimit, version and etc.
- `utilsAppVersion` — Get the application version.
- `utilsAxiosRequestMake` — Generic Axios Call.
- `utilsCacheDelete` — Delete All K/V pairs in NocoCache.
- `utilsCacheGet` — Get All K/V pairs in NocoCache.
- `utilsCloudFeatures`
- `utilsCommandPalette` — Get dynamic command palette suggestions based on scope.
- `utilsCommentCount` — Return the number of comments in the given query.
- `utilsCommentDelete` — Delete comment.
- `utilsCommentList` — List all comments.
- `utilsCommentRow` — Create a new comment in a row.
- `utilsCommentUpdate` — Update comment.
- `utilsErrorReport` — Error Reporting.
- `utilsFeed`
- `utilsTestConnection` — Test the DB Connection.
- `utilsUrlToConfig` — Extract XC URL From JDBC and parse to connection config.
- `viewRowColorConditionAdd`
- `viewRowColorConditionDelete`
- `viewRowColorConditionUpdate`
- `viewRowColorSelectAdd`

</details>
