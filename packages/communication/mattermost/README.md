# @pikku/addon-mattermost

Mattermost integration for Pikku.

## Use it

```bash
bun add @pikku/addon-mattermost
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mattermost', package: '@pikku/addon-mattermost' })
```

## Variables

- `MATTERMOST_BASE_URL` — The base URL for the Mattermost API.

## Credentials

Each user connects their own.

- `mattermost` — Mattermost integration for Pikku.

## Functions

<details>
<summary>All 252 functions</summary>

- `createActionsDialogsOpen` — Open an interactive dialog using a trigger ID provided by a slash command, or some other action payload. See https://docs.mattermost.com/developer/interactive-dialogs.html for more information on interactive dialogs. __Minimum server version: 5.6__.
- `createActionsDialogsSubmit` — Endpoint used by the Mattermost clients to submit a dialog. See https://docs.mattermost.com/developer/interactive-dialogs.html for more information on interactive dialogs. __Minimum server version: 5.6__.
- `createBotsAssign` — Assign a bot to a specified user. ##### Permissions Must have `manage_bots` permission. __Minimum server version__: 5.10.
- `createBotsDisable` — Disable a bot. ##### Permissions Must have `manage_bots` permission. __Minimum server version__: 5.10.
- `createBotsEnable` — Enable a bot. ##### Permissions Must have `manage_bots` permission. __Minimum server version__: 5.10.
- `createBotsIcon` — Set a bot's LHS icon image based on bot_user_id string parameter. Icon image must be SVG format, all other formats are rejected. ##### Permissions Must have `manage_bots` permission. __Minimum server version__: 5.14.
- `createBots` — Create a new bot account on the system. Username is required. ##### Permissions Must have `create_bot` permission. __Minimum server version__: 5.10.
- `createBrandImage` — Uploads a brand image. ##### Permissions Must have `manage_system` permission.
- `createCachesInvalidate` — Purge all the in-memory caches for the Mattermost server. This can have a temporary negative effect on performance while the caches are re-populated. ##### Permissions Must have `manage_system` permission.
- `createChannelsConvert` — Convert into private channel from the provided channel id string. __Minimum server version__: 4.10 ##### Permissions `manage_team` permission for the team of the channel.
- `createChannelsDirect` — Create a new direct message channel between two users. ##### Permissions Must be one of the two users and have `create_direct_channel` permission. Having the `manage_system` permission voids the previous requirements.
- `createChannelsGroup` — Create a new group message channel to group of users. If the logged in user's id is not included in the list, it will be appended to the end. ##### Permissions Must have `create_group_channel` permission.
- `createChannelsMembersIds` — Get a list of channel members based on the provided user ids. ##### Permissions Must have the `read_channel` permission.
- `createChannelsMembersView` — Perform all the actions involved in viewing a channel. This includes marking channels as read, clearing push notifications, and updating the active channel. ##### Permissions Must be logged in as user or have `edit_other_users` permission. __Response only includes `last_viewed_at_times` in Mattermost server 4.3 and newer.__.
- `createChannelsMembers` — Add a user to a channel by creating a channel member object.
- `createChannelsRestore` — Restore channel from the provided channel id string. __Minimum server version__: 3.10 ##### Permissions `manage_team` permission for the team of the channel.
- `createChannels` — Create a new channel. ##### Permissions If creating a public channel, `create_public_channel` permission is required. If creating a private channel, `create_private_channel` permission is required.
- `createCommandsExecute` — Execute a command on a team. ##### Permissions Must have `use_slash_commands` permission for the team the command is in.
- `createCommands` — Create a command for a team. ##### Permissions `manage_slash_commands` for the team the command is in.
- `createComplianceReports` — Create and save a compliance report. ##### Permissions Must have `manage_system` permission.
- `createConfigReload` — Reload the configuration file to pick up on any changes made to it. ##### Permissions Must have `manage_system` permission.
- `createDatabaseRecycle` — Recycle database connections by closing and reconnecting all connections to master and read replica databases. ##### Permissions Must have `manage_system` permission.
- `createElasticsearchPurgeIndexes` — Deletes all Elasticsearch indexes and their contents. After calling this endpoint, it is necessary to schedule a new Elasticsearch indexing job to repopulate the indexes. __Minimum server version__: 4.1 ##### Permissions Must have `manage_system` permission.
- `createElasticsearchTest` — Test the current Elasticsearch configuration to see if the Elasticsearch server can be contacted successfully. Optionally provide a configuration in the request body to test. If no valid configuration is present in the request body the current server configuration will be tested. __Minimum server version__: 4.1 ##### Permissions Must have `manage_system` permission.
- `createEmailTest` — Send a test email to make sure you have your email settings configured correctly. Optionally provide a configuration in the request body to test. If no valid configuration is present in the request body the current server configuration will be tested. ##### Permissions Must have `manage_system` permission.
- `createEmojiSearch` — Search for custom emoji by name based on search criteria provided in the request body. A maximum of 200 results are returned. ##### Permissions Must be authenticated. __Minimum server version__: 4.7.
- `createEmoji` — Create a custom emoji for the team. ##### Permissions Must be authenticated.
- `createFileS3Test` — Send a test to validate if can connect to AWS S3. Optionally provide a configuration in the request body to test. If no valid configuration is present in the request body the current server configuration will be tested. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.8.
- `createFiles` — Uploads a file that can later be attached to a post. This request can either be a multipart/form-data request with a channel_id, files and optional client_ids defined in the FormData, or it can be a request with the channel_id and filename defined as query parameters with the contents of a single file in the body of the request. Only multipart/form-data requests are supported by server versions up to and including 4.7. Server versions 4.8 and higher support both types of requests. ##### Permissions Must have `upload_file` permission.
- `createGroupSearch` — Get a list of group channels for a user which members' usernames match the search term. __Minimum server version__: 5.14.
- `createHooksIncoming` — Create an incoming webhook for a channel. ##### Permissions `manage_webhooks` for the channel the webhook is in.
- `createHooksOutgoingRegenToken` — Regenerate the token for the outgoing webhook. ##### Permissions `manage_webhooks` for system or `manage_webhooks` for the specific team or `manage_webhooks` for the channel.
- `createHooksOutgoing` — Create an outgoing webhook for a team. ##### Permissions `manage_webhooks` for the team the webhook is in.
- `createJobsCancel` — Cancel a job. __Minimum server version: 4.1__ ##### Permissions Must have `manage_jobs` permission.
- `createJobs` — Create a new job. __Minimum server version: 4.1__ ##### Permissions Must have `manage_jobs` permission.
- `createLdapSync` — Synchronize any user attribute changes in the configured AD/LDAP server with Mattermost. ##### Permissions Must have `manage_system` permission.
- `createLdapTest` — Test the current AD/LDAP configuration to see if the AD/LDAP server can be contacted successfully. ##### Permissions Must have `manage_system` permission.
- `createLicense` — Upload a license to enable enterprise features. __Minimum server version__: 4.0 ##### Permissions Must have `manage_system` permission.
- `createLogs` — Add log messages to the server logs. ##### Permissions Users with `manage_system` permission can log ERROR or DEBUG messages. Logged in users can log ERROR or DEBUG messages when `ServiceSettings.EnableDeveloper` is `true` or just DEBUG messages when `false`. Non-logged in users can log ERROR or DEBUG messages when `ServiceSettings.EnableDeveloper` is `true` and cannot log when `false`.
- `createOauthAppsRegenSecret` — Regenerate the client secret for an OAuth 2.0 client application registered with Mattermost. ##### Permissions If app creator, must have `mange_oauth` permission otherwise `manage_system_wide_oauth` permission is required.
- `createOauthApps` — Register an OAuth 2.0 client application with Mattermost as the service provider. ##### Permissions Must have `manage_oauth` permission.
- `createOpengraph` — Get Open Graph Metadata for a specif URL. Use the Open Graph protocol to get some generic metadata about a URL. Used for creating link previews. __Minimum server version__: 3.10 ##### Permissions No permission required but must be logged in.
- `createPluginsDisable` — Disable a previously enabled plugin. Plugins must be enabled in the server's config settings. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.4.
- `createPluginsEnable` — Enable a previously uploaded plugin. Plugins must be enabled in the server's config settings. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.4.
- `createPlugins` — Upload a plugin compressed in a .tar.gz file. Plugins and plugin uploads must be enabled in the server's config settings. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.4.
- `createPostsAction` — Perform a post action, which allows users to interact with integrations through posts. ##### Permissions Must be authenticated and have the `read_channel` permission to the channel the post is in.
- `createPostsEphemeral` — Create a new ephemeral post in a channel. ##### Permissions Must have `create_post_ephemeral` permission (currently only given to system admin).
- `createPostsIdsReactions` — Get a list of reactions made by all users to a given post. ##### Permissions Must have `read_channel` permission for the channel the post is in. __Minimum server version__: 5.8.
- `createPostsPin` — Pin a post to a channel it is in based from the provided post id string. ##### Permissions Must be authenticated and have the `read_channel` permission to the channel the post is in.
- `createPostsUnpin` — Unpin a post to a channel it is in based from the provided post id string. ##### Permissions Must be authenticated and have the `read_channel` permission to the channel the post is in.
- `createPosts` — Create a new post in a channel. To create the post as a comment on another post, provide `root_id`. ##### Permissions Must have `create_post` permission for the channel the post is being created in.
- `createReactions` — Create a reaction. ##### Permissions Must have `read_channel` permission for the channel the post is in.
- `createRolesNames` — Get a list of roles from their names. ##### Permissions Requires an active session but no other permissions. __Minimum server version__: 4.9.
- `createSamlCertificateIdp` — Upload the IDP certificate to be used with your SAML configuration. The server will pick a hard-coded filename for the IdpCertificateFile setting in your `config.json`. ##### Permissions Must have `manage_system` permission.
- `createSamlCertificatePrivate` — Upload the private key to be used for encryption with your SAML configuration. The server will pick a hard-coded filename for the PrivateKeyFile setting in your `config.json`. ##### Permissions Must have `manage_system` permission.
- `createSamlCertificatePublic` — Upload the public certificate to be used for encryption with your SAML configuration. The server will pick a hard-coded filename for the PublicCertificateFile setting in your `config.json`. ##### Permissions Must have `manage_system` permission.
- `createSchemes` — Create a new scheme. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.0.
- `createTeamsChannelsIds` — Get a list of public channels on a team by id. ##### Permissions `view_team` for the team the channels are on.
- `createTeamsChannelsSearch` — Search public channels on a team based on the search term provided in the request body. ##### Permissions Must have the `list_team_channels` permission.
- `createTeamsImage` — Sets the team icon for the team. __Minimum server version__: 4.9 ##### Permissions Must be authenticated and have the `manage_team` permission.
- `createTeamsImport` — Import a team into a existing team. Import users, channels, posts, hooks. ##### Permissions Must have `permission_import_team` permission.
- `createTeamsInviteEmail` — Invite users to the existing team usign the user's email. ##### Permissions Must have `invite_to_team` permission for the team.
- `createTeamsMembersBatch` — Add a number of users to the team by user_id. ##### Permissions Must be authenticated. Authenticated user must have the `add_user_to_team` permission.
- `createTeamsMembersIds` — Get a list of team members based on a provided array of user ids. ##### Permissions Must have `view_team` permission for the team.
- `createTeamsMembersInvite` — Using either an invite id or hash/data pair from an email invite link, add a user to a team. ##### Permissions Must be authenticated.
- `createTeamsMembers` — Add user to the team by user_id. ##### Permissions Must be authenticated and team be open to add self. For adding another user, authenticated user must have the `add_user_to_team` permission.
- `createTeamsPostsSearch` — Search posts in the team and from the provided terms string. ##### Permissions Must be authenticated and have the `view_team` permission.
- `createTeamsRegenerateInviteId` — Regenerates the invite ID used in invite links of a team ##### Permissions Must be authenticated and have the `manage_team` permission.
- `createTeamsSearch` — Search teams based on search term provided in the request body. ##### Permissions Logged in user only shows open teams Logged in user with "manage_system" permission shows all teams.
- `createTeams` — Create a new team on the system. ##### Permissions Must be authenticated and have the `create_team` permission.
- `createUsersEmailVerifySend` — Send an email with a verification link to a user that has an email matching the one in the request body. This endpoint will return success even if the email does not match any users on the system. ##### Permissions No permissions required.
- `createUsersEmailVerify` — Verify the email used by a user to sign-up their account with. ##### Permissions No permissions required.
- `createUsersGroupChannels` — Get an object containing a key per group channel id in the query and its value as a list of users members of that group channel. The user must be a member of the group ids in the query, or they will be omitted from the response. ##### Permissions Requires an active session but no other permissions. __Minimum server version__: 5.14.
- `createUsersIds` — Get a list of users based on a provided list of user ids. ##### Permissions Requires an active session but no other permissions.
- `createUsersImage` — Set a user's profile image based on user_id string parameter. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `createUsersLoginSwitch` — Switch a user's login method from using email to OAuth2/SAML/LDAP or back to email. When switching to OAuth2/SAML, account switching is not complete until the user follows the returned link and completes any steps on the OAuth2/SAML service provider. To switch from email to OAuth2/SAML, specify `current_service`, `new_service`, `email` and `password`. To switch from OAuth2/SAML to email, specify `current_service`, `new_service`, `email` and `new_password`. To switch from email to LDAP/AD, specify `current_service`, `new_service`, `email`, `password`, `ldap_ip` and `new_password` (this is the user's LDAP password). To switch from LDAP/AD to email, specify `current_service`, `new_service`, `ldap_ip`, `password` (this is the user's LDAP password), `email` and `new_password`. Additionally, specify `mfa_code` when trying to switch an account on LDAP/AD or email that has MFA activated. ##### Permissions No current authentication required except when switching from OAuth2/SAML to email.
- `createUsersMfaGenerate` — Generates an multi-factor authentication secret for a user and returns it as a string and as base64 encoded QR code image. ##### Permissions Must be logged in as the user or have the `edit_other_users` permission.
- `createUsersMfa` — Check if a user has multi-factor authentication active on their account by providing a login id. Used to check whether an MFA code needs to be provided when logging in. ##### Permissions No permission required.
- `createUsersPasswordResetSend` — Send an email containing a link for resetting the user's password. The link will contain a one-use, timed recovery code tied to the user's account. Only works for non-SSO users. ##### Permissions No permissions required.
- `createUsersPasswordReset` — Update the password for a user using a one-use, timed recovery code tied to the user's account. Only works for non-SSO users. ##### Permissions No permissions required.
- `createUsersPreferencesDelete` — Delete a list of the user's preferences. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `createUsersSearch` — Get a list of users based on search criteria provided in the request body. Searches are typically done against username, full name, nickname and email unless otherwise configured by the server. ##### Permissions Requires an active session and `read_channel` and/or `view_team` permissions for any channels or teams specified in the request body.
- `createUsersSessionsRevokeAll` — Revokes all user sessions from the provided user id and session id strings. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission. __Minimum server version__: 4.4.
- `createUsersSessionsRevoke` — Revokes a user session from the provided user id and session id strings. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `createUsersStatusIds` — Get a list of user statuses by id from the server. ##### Permissions Must be authenticated.
- `createUsersTermsOfService` — Records user action when they accept or decline custom terms of service. Records the action in audit table. Updates user's last accepted terms of service ID if they accepted it. __Minimum server version__: 5.4 ##### Permissions Must be logged in as the user being acted on.
- `createUsersTokensDisable` — Disable a personal access token and delete any sessions using the token. The token can be re-enabled using `/users/tokens/enable`. __Minimum server version__: 4.4 ##### Permissions Must have `revoke_user_access_token` permission. For non-self requests, must also have the `edit_other_users` permission.
- `createUsersTokensEnable` — Re-enable a personal access token that has been disabled. __Minimum server version__: 4.4 ##### Permissions Must have `create_user_access_token` permission. For non-self requests, must also have the `edit_other_users` permission.
- `createUsersTokensRevoke` — Revoke a user access token and delete any sessions using the token. __Minimum server version__: 4.1 ##### Permissions Must have `revoke_user_access_token` permission. For non-self requests, must also have the `edit_other_users` permission.
- `createUsersTokensSearch` — Get a list of tokens based on search criteria provided in the request body. Searches are done against the token id, user id and username. __Minimum server version__: 4.7 ##### Permissions Must have `manage_system` permission.
- `createUsersTokens` — Generate a user access token that can be used to authenticate with the Mattermost REST API. __Minimum server version__: 4.1 ##### Permissions Must have `create_user_access_token` permission. For non-self requests, must also have the `edit_other_users` permission.
- `createUsersUsernames` — Get a list of users based on a provided list of usernames. ##### Permissions Requires an active session but no other permissions.
- `createUsers` — Create a new user on the system. Password is required for email login. For other authentication types such as LDAP or SAML, auth_data and auth_service fields are required. ##### Permissions No permission required but user creation can be controlled by server configuration.
- `deleteBotsIcon` — Delete bot's LHS icon image based on bot_user_id string parameter. ##### Permissions Must have `manage_bots` permission. __Minimum server version__: 5.14.
- `deleteBrandImage` — Deletes the previously uploaded brand image. Returns 404 if no brand image has been uploaded. ##### Permissions Must have `manage_system` permission. __Minimum server version: 5.6__.
- `deleteChannel` — Soft deletes a channel, by marking the channel as deleted in the database. Soft deleted channels will not be accessible in the user interface. Direct and group message channels cannot be deleted. ##### Permissions `delete_public_channel` permission if the channel is public, `delete_private_channel` permission if the channel is private, or have `manage_system` permission.
- `deleteChannelsMember` — Delete a channel member, effectively removing them from a channel. In server version 5.3 and later, channel members can only be deleted from public or private channels. ##### Permissions `manage_public_channel_members` permission if the channel is public. `manage_private_channel_members` permission if the channel is private.
- `deleteCommand` — Delete a command based on command id string. ##### Permissions Must have `manage_slash_commands` permission for the team the command is in.
- `deleteEmoji` — Delete a custom emoji. ##### Permissions Must have the `manage_team` or `manage_system` permissions or be the user who created the emoji.
- `deleteHooksOutgoing` — Delete an outgoing webhook given the hook id. ##### Permissions `manage_webhooks` for system or `manage_webhooks` for the specific team or `manage_webhooks` for the channel.
- `deleteLicense` — Remove the license file from the server. This will disable all enterprise features. __Minimum server version__: 4.0 ##### Permissions Must have `manage_system` permission.
- `deleteOauthApp` — Delete and unregister an OAuth 2.0 client application ##### Permissions If app creator, must have `mange_oauth` permission otherwise `manage_system_wide_oauth` permission is required.
- `deletePlugin` — Remove the plugin with the provided ID from the server. All plugin files are deleted. Plugins must be enabled in the server's config settings. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.4.
- `deletePost` — Soft deletes a post, by marking the post as deleted in the database. Soft deleted posts will not be returned in post queries. ##### Permissions Must be logged in as the user or have `delete_others_posts` permission.
- `deleteSamlCertificateIdp` — Delete the current IDP certificate being used with your SAML configuration. This will also disable SAML on your system as this certificate is required for SAML. ##### Permissions Must have `manage_system` permission.
- `deleteSamlCertificatePrivate` — Delete the current private key being used with your SAML configuration. This will also disable encryption for SAML on your system as this key is required for that. ##### Permissions Must have `manage_system` permission.
- `deleteSamlCertificatePublic` — Delete the current public certificate being used with your SAML configuration. This will also disable encryption for SAML on your system as this certificate is required for that. ##### Permissions Must have `manage_system` permission.
- `deleteScheme` — Soft deletes a scheme, by marking the scheme as deleted in the database. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.0.
- `deleteTeam` — Soft deletes a team, by marking the team as deleted in the database. Soft deleted teams will not be accessible in the user interface. Optionally use the permanent query parameter to hard delete the team for compliance reasons. As of server version 5.0, to use this feature `ServiceSettings.EnableAPITeamDeletion` must be set to `true` in the server's configuration. ##### Permissions Must have the `manage_team` permission.
- `deleteTeamsImage` — Remove the team icon for the team. __Minimum server version__: 4.10 ##### Permissions Must be authenticated and have the `manage_team` permission.
- `deleteTeamsInvitesEmail` — Invalidate active email invitations that have not been accepted by the user. ##### Permissions Must have `manage_system` permission.
- `deleteTeamsMember` — Delete the team member object for a user, effectively removing them from a team. ##### Permissions Must be logged in as the user or have the `remove_user_from_team` permission.
- `deleteUser` — Deactivates the user and revokes all its sessions by archiving its user object. ##### Permissions Must be logged in as the user being deactivated or have the `edit_other_users` permission.
- `deleteUsersImage` — Delete user's profile image and reset to default image based on user_id string parameter. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission. __Minimum server version__: 5.5.
- `deleteUsersPostsReaction` — Deletes a reaction made by a user from the given post. ##### Permissions Must be user or have `manage_system` permission.
- `getBot` — Get a bot specified by its bot id. ##### Permissions Must have `read_bots` permission for bots you are managing, and `read_others_bots` permission for bots others are managing. __Minimum server version__: 5.10.
- `getChannel` — Get channel from the provided channel id string. ##### Permissions `read_channel` permission for the channel.
- `getChannelsMember` — Get a channel member. ##### Permissions `read_channel` permission for the channel.
- `getComplianceReport` — Get a compliance reports previously created. ##### Permissions Must have `manage_system` permission.
- `getEmojiName` — Get some metadata for a custom emoji using its name. ##### Permissions Must be authenticated. __Minimum server version__: 4.7.
- `getEmoji` — Get some metadata for a custom emoji. ##### Permissions Must be authenticated.
- `getFile` — Gets a file that has been uploaded previously. ##### Permissions Must have `read_channel` permission or be uploader of the file.
- `getHooksIncoming` — Get an incoming webhook given the hook id. ##### Permissions `manage_webhooks` for system or `manage_webhooks` for the specific team or `manage_webhooks` for the channel.
- `getHooksOutgoing` — Get an outgoing webhook given the hook id. ##### Permissions `manage_webhooks` for system or `manage_webhooks` for the specific team or `manage_webhooks` for the channel.
- `getJob` — Gets a single job. __Minimum server version: 4.1__ ##### Permissions Must have `manage_jobs` permission.
- `getJobsType` — Get a page of jobs of the given type. Use the query parameters to modify the behaviour of this endpoint. __Minimum server version: 4.1__ ##### Permissions Must have `manage_jobs` permission.
- `getOauthApp` — Get an OAuth 2.0 client application registered with Mattermost. ##### Permissions If app creator, must have `mange_oauth` permission otherwise `manage_system_wide_oauth` permission is required.
- `getPost` — Get a single post. ##### Permissions Must have `read_channel` permission for the channel the post is in or if the channel is public, have the `read_public_channels` permission for the team.
- `getRole` — Get a role from the provided role id. ##### Permissions Requires an active session but no other permissions. __Minimum server version__: 4.9.
- `getRolesName` — Get a role from the provided role name. ##### Permissions Requires an active session but no other permissions. __Minimum server version__: 4.9.
- `getScheme` — Get a scheme from the provided scheme id. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.0.
- `getTeam` — Get a team on the system. ##### Permissions Must be authenticated and have the `view_team` permission.
- `getTeamsChannelsName` — Gets channel from the provided team id and channel name strings. ##### Permissions `read_channel` permission for the channel.
- `getTeamsInvite` — Get the `name`, `display_name`, `description` and `id` for a team from the invite id. __Minimum server version__: 4.0 ##### Permissions No authentication required.
- `getTeamsMember` — Get a team member on the system. ##### Permissions Must be authenticated and have the `view_team` permission.
- `getTeamsNameChannelsName` — Gets a channel from the provided team name and channel name strings. ##### Permissions `read_channel` permission for the channel.
- `getTeamsName` — Get a team based on provided name string ##### Permissions Must be authenticated, team type is open and have the `view_team` permission.
- `getUser` — Get a user a object. Sensitive information will be sanitized out. ##### Permissions Requires an active session but no other permissions.
- `getUsersEmail` — Get a user object by providing a user email. Sensitive information will be sanitized out. ##### Permissions Requires an active session and for the current session to be able to view another user's email based on the server's privacy settings.
- `getUsersPreference` — Lists the current user's stored preferences in the given category. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `getUsersPreferencesName` — Gets a single preference for the current user with the given category and name. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `getUsersToken` — Get a user access token. Does not include the actual authentication token. __Minimum server version__: 4.1 ##### Permissions Must have `read_user_access_token` permission. For non-self requests, must also have the `edit_other_users` permission.
- `getUsersUsername` — Get a user object by providing a username. Sensitive information will be sanitized out. ##### Permissions Requires an active session but no other permissions.
- `listAnalyticsOld` — Get some analytics data about the system. This endpoint uses the old format, the `/analytics` route is reserved for the new format when it gets implemented. The returned JSON changes based on the `name` query parameter but is always key/value pairs. __Minimum server version__: 4.0 ##### Permissions Must have `manage_system` permission.
- `listAudits` — Get a page of audits for all users on the system, selected with `page` and `per_page` query parameters. ##### Permissions Must have `manage_system` permission.
- `listBotsIcon` — Get a bot's LHS icon image based on bot_user_id string parameter. ##### Permissions Must be logged in. __Minimum server version__: 5.14.
- `listBots` — Get a page of a list of bots. ##### Permissions Must have `read_bots` permission for bots you are managing, and `read_others_bots` permission for bots others are managing. __Minimum server version__: 5.10.
- `listBrandImage` — Get the previously uploaded brand image. Returns 404 if no brand image has been uploaded. ##### Permissions No permission required.
- `listChannelsGroups` — Retrieve the list of groups associated with a given channel. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.11.
- `listChannelsMembers` — Get a page of members for a channel. ##### Permissions `read_channel` permission for the channel.
- `listChannelsPinned` — Get a list of pinned posts for channel.
- `listChannelsPosts` — Get a page of posts in a channel. Use the query parameters to modify the behaviour of this endpoint. The parameters `since`, `before` and `after` must not be used together. ##### Permissions Must have `read_channel` permission for the channel.
- `listChannelsStats` — Get statistics for a channel. ##### Permissions Must have the `read_channel` permission.
- `listChannelsTimezones` — Get a list of timezones for the users who are in this channel. __Minimum server version__: 5.6 ##### Permissions Must have the `read_channel` permission.
- `listClusterStatus` — Get a set of information for each node in the cluster, useful for checking the status and health of each node. ##### Permissions Must have `manage_system` permission.
- `listCommands` — List commands for a team. ##### Permissions `manage_slash_commands` if need list custom commands.
- `listComplianceReportsDownload` — Download the full contents of a report as a file. ##### Permissions Must have `manage_system` permission.
- `listComplianceReports` — Get a list of compliance reports previously created by page, selected with `page` and `per_page` query parameters. ##### Permissions Must have `manage_system` permission.
- `listConfigClient` — Get a subset of the server configuration needed by the client. ##### Permissions No permission required.
- `listConfigEnvironment` — Retrieve a json object mirroring the server configuration where fields are set to true if the corresponding config setting is set through an environment variable. Settings that haven't been set through environment variables will be missing from the object. __Minimum server version__: 4.10 ##### Permissions Must have `manage_system` permission.
- `listConfig` — Retrieve the current server configuration ##### Permissions Must have `manage_system` permission.
- `listDataRetentionPolicy` — Gets the current data retention policy details from the server, including what data should be purged and the cutoff times for each data type that should be purged. __Minimum server version__: 4.3 ##### Permissions Requires an active session but no other permissions.
- `listEmojiAutocomplete` — Get a list of custom emoji with names starting with or matching the provided name. Returns a maximum of 100 results. ##### Permissions Must be authenticated. __Minimum server version__: 4.7.
- `listEmojiImage` — Get the image for a custom emoji. ##### Permissions Must be authenticated.
- `listEmoji` — Get a page of metadata for custom emoji on the system. Since server version 4.7, sort using the `sort` query parameter. ##### Permissions Must be authenticated.
- `listFilesInfo` — Gets a file's info. ##### Permissions Must have `read_channel` permission or be uploader of the file.
- `listFilesLink` — Gets a public link for a file that can be accessed without logging into Mattermost. ##### Permissions Must have `read_channel` permission or be uploader of the file.
- `listFilesPreview` — Gets a file's preview. ##### Permissions Must have `read_channel` permission or be uploader of the file.
- `listFilesThumbnail` — Gets a file's thumbnail. ##### Permissions Must have `read_channel` permission or be uploader of the file.
- `listHooksIncoming` — Get a page of a list of incoming webhooks. Optionally filter for a specific team using query parameters. ##### Permissions `manage_webhooks` for the system or `manage_webhooks` for the specific team.
- `listHooksOutgoing` — Get a page of a list of outgoing webhooks. Optionally filter for a specific team or channel using query parameters. ##### Permissions `manage_webhooks` for the system or `manage_webhooks` for the specific team/channel.
- `listJobs` — Get a page of jobs. Use the query parameters to modify the behaviour of this endpoint. __Minimum server version: 4.1__ ##### Permissions Must have `manage_jobs` permission.
- `listLicenseClient` — Get a subset of the server license needed by the client. ##### Permissions No permission required but having the `manage_system` permission returns more information.
- `listLogs` — Get a page of server logs, selected with `page` and `logs_per_page` query parameters. ##### Permissions Must have `manage_system` permission.
- `listOauthAppsInfo` — Get public information about an OAuth 2.0 client application registered with Mattermost. The application's client secret will be blanked out. ##### Permissions Must be authenticated.
- `listOauthApps` — Get a page of OAuth 2.0 client applications registered with Mattermost. ##### Permissions With `manage_oauth` permission, the apps registered by the logged in user are returned. With `manage_system_wide_oauth` permission, all apps regardless of creator are returned.
- `listPluginsWebapp` — Get a list of web app plugins installed and activated on the server. ##### Permissions No permissions required. __Minimum server version__: 4.4.
- `listPlugins` — Get a list of inactive and a list of active plugin manifests. Plugins must be enabled in the server's config settings. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.4.
- `listPostsFilesInfo` — Gets a list of file information objects for the files attached to a post. ##### Permissions Must have `read_channel` permission for the channel the post is in.
- `listPostsReactions` — Get a list of reactions made by all users to a given post. ##### Permissions Must have `read_channel` permission for the channel the post is in.
- `listPostsThread` — Get a post and the rest of the posts in the same thread. ##### Permissions Must have `read_channel` permission for the channel the post is in or if the channel is public, have the `read_public_channels` permission for the team.
- `listSamlCertificateStatus` — Get the status of the uploaded certificates and keys in use by your SAML configuration. ##### Permissions Must have `manage_system` permission.
- `listSamlMetadata` — Get SAML metadata from the server. SAML must be configured properly. ##### Permissions No permission required.
- `listSchemesChannels` — Get a page of channels which use this scheme. The provided Scheme ID should be for a Channel-scoped Scheme. Use the query parameters to modify the behaviour of this endpoint. ##### Permissions `manage_system` permission is required. __Minimum server version__: 5.0.
- `listSchemesTeams` — Get a page of teams which use this scheme. The provided Scheme ID should be for a Team-scoped Scheme. Use the query parameters to modify the behaviour of this endpoint. ##### Permissions `manage_system` permission is required. __Minimum server version__: 5.0.
- `listSchemes` — Get a page of schemes. Use the query parameters to modify the behaviour of this endpoint. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.0.
- `listSystemPing` — Check if the server is up and healthy based on the configuration setting `GoRoutineHealthThreshold`. If `GoRoutineHealthThreshold` and the number of goroutines on the server exceeds that threshold the server is considered unhealthy. If `GoRoutineHealthThreshold` is not set or the number of goroutines is below the threshold the server is considered healthy. __Minimum server version__: 3.10 ##### Permissions Must be logged in.
- `listTeamsChannelsAutocomplete` — Autocomplete public channels on a team based on the search term provided in the request URL. __Minimum server version__: 4.7 ##### Permissions Must have the `list_team_channels` permission.
- `listTeamsChannelsDeleted` — Get a page of deleted channels on a team based on query string parameters - team_id, page and per_page. __Minimum server version__: 3.10 ##### Permissions Must be authenticated and have the `manage_team` permission.
- `listTeamsChannelsSearchAutocomplete` — Autocomplete your channels on a team based on the search term provided in the request URL. __Minimum server version__: 5.4 ##### Permissions Must have the `list_team_channels` permission.
- `listTeamsChannels` — Get a page of public channels on a team based on query string parameters - page and per_page. ##### Permissions Must be authenticated and have the `list_team_channels` permission.
- `listTeamsCommandsAutocomplete` — List autocomplete commands in the team. ##### Permissions `view_team` for the team.
- `listTeamsGroups` — Retrieve the list of groups associated with a given team. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.11.
- `listTeamsImage` — Get the team icon of the team. __Minimum server version__: 4.9 ##### Permissions User must be authenticated. In addition, team must be open or the user must have the `view_team` permission.
- `listTeamsMembers` — Get a page team members list based on query string parameters - team id, page and per page. ##### Permissions Must be authenticated and have the `view_team` permission.
- `listTeamsNameExists` — Check if the team exists based on a team name. ##### Permissions Must be authenticated.
- `listTeamsStats` — Get a team stats on the system. ##### Permissions Must be authenticated and have the `view_team` permission.
- `listTeams` — For regular users only returns open teams. Users with the "manage_system" permission will return teams regardless of type. The result is based on query string parameters - page and per_page. ##### Permissions Must be authenticated. "manage_system" permission is required to show all teams.
- `listUsersAudits` — Get a list of audit by providing the user GUID. ##### Permissions Must be logged in as the user or have the `edit_other_users` permission.
- `listUsersAutocomplete` — Get a list of users for the purpose of autocompleting based on the provided search term. Specify a combination of `team_id` and `channel_id` to filter results further. ##### Permissions Requires an active session and `view_team` and `read_channel` on any teams or channels used to filter the results further.
- `listUsersChannelsPostsUnread` — Get posts around last unread post by a user in a channel. Use the query parameters `limit_before` and `limit_after` to modify the number of posts returned from this endpoint. ##### Permissions Must be logged in as the user or have `edit_other_users` permission, and must have `read_channel` permission for the channel.
- `listUsersChannelsUnread` — Get the total unread messages and mentions for a channel for a user. ##### Permissions Must be logged in as user and have the `read_channel` permission, or have `edit_other_usrs` permission.
- `listUsersImageDefault` — Returns the default (generated) user profile image based on user_id string parameter. ##### Permissions Must be logged in. __Minimum server version__: 5.5.
- `listUsersImage` — Get a user's profile image based on user_id string parameter. ##### Permissions Must be logged in.
- `listUsersOauthAppsAuthorized` — Get a page of OAuth 2.0 client applications authorized to access a user's account. ##### Permissions Must be authenticated as the user or have `edit_other_users` permission.
- `listUsersPostsFlagged` — Get a page of flagged posts of a user provided user id string. Selects from a channel, team or all flagged posts by a user. ##### Permissions Must be user or have `manage_system` permission.
- `listUsersPreferences` — Get a list of the user's preferences. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `listUsersSessions` — Get a list of sessions by providing the user GUID. Sensitive information will be sanitized out. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `listUsersStats` — Get a total count of users in the system. ##### Permissions Must be authenticated.
- `listUsersStatus` — Get user status by id from the server. ##### Permissions Must be authenticated.
- `listUsersTeamsChannelsMembers` — Get all channel members on a team for a user. ##### Permissions Logged in as the user and `view_team` permission for the team. Having `manage_system` permission voids the previous requirements.
- `listUsersTeamsChannels` — Get all the channels on a team for a user. ##### Permissions Logged in as the user, or have `edit_other_users` permission, and `view_team` permission for the team.
- `listUsersTeamsMembers` — Get a list of team members for a user. Useful for getting the ids of teams the user is on and the roles they have in those teams. ##### Permissions Must be logged in as the user or have the `edit_other_users` permission.
- `listUsersTeamsUnread2` — Get the unread mention and message counts for a team for the specified user. ##### Permissions Must be the user or have `edit_other_users` permission and have `view_team` permission for the team.
- `listUsersTeamsUnread` — Get the count for unread messages and mentions in the teams the user is a member of. ##### Permissions Must be logged in.
- `listUsersTeams` — Get a list of teams that a user is on. ##### Permissions Must be authenticated as the user or have the `manage_system` permission.
- `listUsersTermsOfService` — Will be deprecated in v6.0 Fetches user's latest terms of service action if the latest action was for acceptance. __Minimum server version__: 5.6 ##### Permissions Must be logged in as the user being acted on.
- `listUsersTokens2` — Get a page of user access tokens for users on the system. Does not include the actual authentication tokens. Use query parameters for paging. __Minimum server version__: 4.7 ##### Permissions Must have `manage_system` permission.
- `listUsersTokens` — Get a list of user access tokens for a user. Does not include the actual authentication tokens. Use query parameters for paging. __Minimum server version__: 4.1 ##### Permissions Must have `read_user_access_token` permission. For non-self requests, must also have the `edit_other_users` permission.
- `listUsers` — Get a page of a list of users. Based on query string parameters, select users from a team, channel, or select users not in a specific channel. Since server version 4.0, some basic sorting is available using the `sort` query parameter. Sorting is currently only supported when selecting users on a team. ##### Permissions Requires an active session and (if specified) membership to the channel or team being selected from.
- `updateBot` — Partially update a bot by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions Must have `manage_bots` permission. __Minimum server version__: 5.10.
- `updateChannel` — Update a channel. The fields that can be updated are listed as parameters. Omitted fields will be treated as blanks. ##### Permissions If updating a public channel, `manage_public_channel_members` permission is required. If updating a private channel, `manage_private_channel_members` permission is required.
- `updateChannelsMembersNotifyProps` — Update a user's notification properties for a channel. Only the provided fields are updated. ##### Permissions Must be logged in as the user or have `edit_other_users` permission.
- `updateChannelsMembersRoles` — Update a user's roles for a channel. ##### Permissions Must have `manage_channel_roles` permission for the channel.
- `updateChannelsMembersSchemeRoles` — Update a channel member's scheme_admin/scheme_user properties. Typically this should either be `scheme_admin=false, scheme_user=true` for ordinary channel member, or `scheme_admin=true, scheme_user=true` for a channel admin. __Minimum server version__: 5.0 ##### Permissions Must be authenticated and have the `manage_channel_roles` permission.
- `updateChannelsPatch` — Partially update a channel by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions If updating a public channel, `manage_public_channel_members` permission is required. If updating a private channel, `manage_private_channel_members` permission is required.
- `updateChannelsScheme` — Set a channel's scheme, more specifically sets the scheme_id value of a channel record. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 4.10.
- `updateCommand` — Update a single command based on command id string and Command struct. ##### Permissions Must have `manage_slash_commands` permission for the team the command is in.
- `updateCommandsRegenToken` — Generate a new token for the command based on command id string. ##### Permissions Must have `manage_slash_commands` permission for the team the command is in.
- `updateConfig` — Submit a new configuration for the server to use. As of server version 4.8, the `PluginSettings.EnableUploads` setting cannot be modified by this endpoint. ##### Permissions Must have `manage_system` permission.
- `updateHooksIncoming` — Update an incoming webhook given the hook id. ##### Permissions `manage_webhooks` for system or `manage_webhooks` for the specific team or `manage_webhooks` for the channel.
- `updateHooksOutgoing` — Update an outgoing webhook given the hook id. ##### Permissions `manage_webhooks` for system or `manage_webhooks` for the specific team or `manage_webhooks` for the channel.
- `updateOauthApp` — Update an OAuth 2.0 client application based on OAuth struct. ##### Permissions If app creator, must have `mange_oauth` permission otherwise `manage_system_wide_oauth` permission is required.
- `updatePost` — Update a post. Only the fields listed below are updatable, omitted fields will be treated as blank. ##### Permissions Must have `edit_post` permission for the channel the post is in.
- `updatePostsPatch` — Partially update a post by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions Must have the `edit_post` permission.
- `updateRolesPatch` — Partially update a role by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions `manage_system` permission is required. __Minimum server version__: 4.9.
- `updateSchemesPatch` — Partially update a scheme by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions `manage_system` permission is required. __Minimum server version__: 5.0.
- `updateTeam` — Update a team by providing the team object. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions Must have the `manage_team` permission.
- `updateTeamsMembersRoles` — Update a team member roles. Valid team roles are "team_user", "team_admin" or both of them. Overwrites any previously assigned team roles. ##### Permissions Must be authenticated and have the `manage_team_roles` permission.
- `updateTeamsMembersSchemeRoles` — Update a team member's scheme_admin/scheme_user properties. Typically this should either be `scheme_admin=false, scheme_user=true` for ordinary team member, or `scheme_admin=true, scheme_user=true` for a team admin. __Minimum server version__: 5.0 ##### Permissions Must be authenticated and have the `manage_team_roles` permission.
- `updateTeamsPatch` — Partially update a team by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions Must have the `manage_team` permission.
- `updateTeamsScheme` — Set a team's scheme, more specifically sets the scheme_id value of a team record. ##### Permissions Must have `manage_system` permission. __Minimum server version__: 5.0.
- `updateUser` — Update a user by providing the user object. The fields that can be updated are defined in the request body, all other provided fields will be ignored. Any fields not included in the request body will be set to null or reverted to default values. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `updateUsersActive` — Update user active or inactive status. __Since server version 4.6, users using a SSO provider to login can be activated or deactivated with this endpoint. However, if their activation status in Mattermost does not reflect their status in the SSO provider, the next synchronization or login by that user will reset the activation status to that of their account in the SSO provider. Server versions 4.5 and before do not allow activation or deactivation of SSO users from this endpoint.__ ##### Permissions User can deactivate themselves. User with `manage_system` permission can activate or deactivate a user.
- `updateUsersAuth` — Updates a user's authentication method. This can be used to change them to/from LDAP authentication for example. __Minimum server version__: 4.6 ##### Permissions Must have the `edit_other_users` permission.
- `updateUsersMfa` — Activates multi-factor authentication for the user if `activate` is true and a valid `code` is provided. If activate is false, then `code` is not required and multi-factor authentication is disabled for the user. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `updateUsersPassword` — Update a user's password. New password must meet password policy set by server configuration. Current password is required if you're updating your own password. ##### Permissions Must be logged in as the user the password is being changed for or have `manage_system` permission.
- `updateUsersPatch` — Partially update a user by providing only the fields you want to update. Omitted fields will not be updated. The fields that can be updated are defined in the request body, all other provided fields will be ignored. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `updateUsersPreferences` — Save a list of the user's preferences. ##### Permissions Must be logged in as the user being updated or have the `edit_other_users` permission.
- `updateUsersRoles` — Update a user's system-level roles. Valid user roles are "system_user", "system_admin" or both of them. Overwrites any previously assigned system-level roles. ##### Permissions Must have the `manage_roles` permission.
- `updateUsersSessionsDevice` — Attach a mobile device id to the currently logged in session. This will enable push notifications for a user, if configured by the server. ##### Permissions Must be authenticated.
- `updateUsersStatus` — Manually set a user's status. When setting a user's status, the status will remain that value until set "online" again, which will return the status to being automatically updated based on user activity. ##### Permissions Must have `edit_other_users` permission for the team.

</details>
