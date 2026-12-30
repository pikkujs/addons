# @pikku/addon-slack

Slack integration for Pikku.

## Use it

```bash
bun add @pikku/addon-slack
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'slack', package: '@pikku/addon-slack' })
```

## Secrets

- `SLACK_OAUTH_APP` — OAuth2 app client id and secret for Slack. [Where to get it](https://api.slack.com/apps).

## Variables

- `SLACK_BASE_URL` — The base URL for the Slack API.

## Credentials

Each user connects their own.

- `slack` — Connects a Slack workspace as your Slack app. It asks for broad access: reading and posting messages, managing channels, files, reminders and user groups, editing users and their profiles, and the admin scopes that manage the workspace, its apps, invites and users. [Where to get it](https://api.slack.com/apps).

## Functions

<details>
<summary>All 174 functions</summary>

- `adminAppsApprove` — Approve an app for installation on a workspace.
- `adminAppsApprovedList` — List approved apps for an org or workspace.
- `adminAppsRequestsList` — List app requests for a team/workspace.
- `adminAppsRestrict` — Restrict an app for installation on a workspace.
- `adminAppsRestrictedList` — List restricted apps for an org or workspace.
- `adminConversationsArchive` — Archive a public or private channel.
- `adminConversationsConvertToPrivate` — Convert a public channel to a private channel.
- `adminConversationsCreate` — Create a public or private channel-based conversation.
- `adminConversationsDelete` — Delete a public or private channel.
- `adminConversationsDisconnectShared` — Disconnect a connected channel from one or more workspaces.
- `adminConversationsEkmListOriginalConnectedChannelInfo` — List all disconnected channels—i.e., channels that were once connected to other workspaces and then disconnected—and the corresponding original channel IDs for key revocation with EKM.
- `adminConversationsGetConversationPrefs` — Get conversation preferences for a public or private channel.
- `adminConversationsGetTeams` — Get all the workspaces a given public or private channel is connected to within this Enterprise org.
- `adminConversationsInvite` — Invite a user to a public or private channel.
- `adminConversationsRename` — Rename a public or private channel.
- `adminConversationsRestrictAccessAddGroup` — Add an allowlist of IDP groups for accessing a channel.
- `adminConversationsRestrictAccessListGroups` — List all IDP Groups linked to a channel.
- `adminConversationsRestrictAccessRemoveGroup` — Remove a linked IDP group linked from a private channel.
- `adminConversationsSearch` — Search for public or private channels in an Enterprise organization.
- `adminConversationsSetConversationPrefs` — Set the posting permissions for a public or private channel.
- `adminConversationsSetTeams` — Set the workspaces in an Enterprise grid org that connect to a public or private channel.
- `adminConversationsUnarchive` — Unarchive a public or private channel.
- `adminEmojiAddAlias` — Add an emoji alias.
- `adminEmojiAdd` — Add an emoji.
- `adminEmojiList` — List emoji for an Enterprise Grid organization.
- `adminEmojiRemove` — Remove an emoji across an Enterprise Grid organization.
- `adminEmojiRename` — Rename an emoji.
- `adminInviteRequestsApprove` — Approve a workspace invite request.
- `adminInviteRequestsApprovedList` — List all approved workspace invite requests.
- `adminInviteRequestsDeniedList` — List all denied workspace invite requests.
- `adminInviteRequestsDeny` — Deny a workspace invite request.
- `adminInviteRequestsList` — List all pending workspace invite requests.
- `adminTeamsAdminsList` — List all of the admins on a given workspace.
- `adminTeamsCreate` — Create an Enterprise team.
- `adminTeamsList` — List all teams on an Enterprise organization.
- `adminTeamsOwnersList` — List all of the owners on a given workspace.
- `adminTeamsSettingsInfo` — Fetch information about settings in a workspace.
- `adminTeamsSettingsSetDefaultChannels` — Set the default channels of a workspace.
- `adminTeamsSettingsSetDescription` — Set the description of a given workspace.
- `adminTeamsSettingsSetDiscoverability` — An API method that allows admins to set the discoverability of a given workspace.
- `adminTeamsSettingsSetIcon` — Sets the icon of a workspace.
- `adminTeamsSettingsSetName` — Set the name of a given workspace.
- `adminUsergroupsAddChannels` — Add one or more default channels to an IDP group.
- `adminUsergroupsAddTeams` — Associate one or more default workspaces with an organization-wide IDP group.
- `adminUsergroupsListChannels` — List the channels linked to an org-level IDP group (user group).
- `adminUsergroupsRemoveChannels` — Remove one or more default channels from an org-level IDP group (user group).
- `adminUsersAssign` — Add an Enterprise user to a workspace.
- `adminUsersInvite` — Invite a user to a workspace.
- `adminUsersList` — List users on a workspace.
- `adminUsersRemove` — Remove a user from a workspace.
- `adminUsersSessionInvalidate` — Invalidate a single session for a user by session_id.
- `adminUsersSessionReset` — Wipes all valid sessions on all devices for a given user.
- `adminUsersSetAdmin` — Set an existing guest, regular user, or owner to be an admin user.
- `adminUsersSetExpiration` — Set an expiration for a guest user.
- `adminUsersSetOwner` — Set an existing guest, regular user, or admin user to be a workspace owner.
- `adminUsersSetRegular` — Set an existing guest user, admin user, or owner to be a regular user.
- `apiTest` — Checks API calling code.
- `appsEventAuthorizationsList` — Get a list of authorizations for the given event context. Each authorization represents an app installation that the event is visible to.
- `appsPermissionsInfo` — Returns list of permissions this app has on a team.
- `appsPermissionsRequest` — Allows an app to request additional scopes.
- `appsPermissionsResourcesList` — Returns list of resource grants this app has on a team.
- `appsPermissionsScopesList` — Returns list of scopes this app has on a team.
- `appsPermissionsUsersList` — Returns list of user grants and corresponding scopes this app has on a team.
- `appsPermissionsUsersRequest` — Enables an app to trigger a permissions modal to grant an app access to a user access scope.
- `appsUninstall` — Uninstalls your app from a workspace.
- `authRevoke` — Revokes a token.
- `authTest` — Checks authentication & identity.
- `botsInfo` — Gets information about a bot user.
- `callsAdd` — Registers a new Call.
- `callsEnd` — Ends a Call.
- `callsInfo` — Returns information about a Call.
- `callsParticipantsAdd` — Registers new participants added to a Call.
- `callsParticipantsRemove` — Registers participants removed from a Call.
- `callsUpdate` — Updates information about a Call.
- `chatDeleteScheduledMessage` — Deletes a pending scheduled message from the queue.
- `chatDelete` — Deletes a message.
- `chatGetPermalink` — Retrieve a permalink URL for a specific extant message.
- `chatMeMessage` — Share a me message into a channel.
- `chatPostEphemeral` — Sends an ephemeral message to a user in a channel.
- `chatPostMessage` — Sends a message to a channel.
- `chatScheduleMessage` — Schedules a message to be sent to a channel.
- `chatScheduledMessagesList` — Returns a list of scheduled messages.
- `chatUnfurl` — Provide custom unfurl behavior for user-posted URLs.
- `chatUpdate` — Updates a message.
- `conversationsArchive` — Archives a conversation.
- `conversationsClose` — Closes a direct message or multi-person direct message.
- `conversationsCreate` — Initiates a public or private channel-based conversation.
- `conversationsHistory` — Fetches a conversation's history of messages and events.
- `conversationsInfo` — Retrieve information about a conversation.
- `conversationsInvite` — Invites users to a channel.
- `conversationsJoin` — Joins an existing conversation.
- `conversationsKick` — Removes a user from a conversation.
- `conversationsLeave` — Leaves a conversation.
- `conversationsList` — Lists all channels in a Slack team.
- `conversationsMark` — Sets the read cursor in a channel.
- `conversationsMembers` — Retrieve members of a conversation.
- `conversationsOpen` — Opens or resumes a direct message or multi-person direct message.
- `conversationsRename` — Renames a conversation.
- `conversationsReplies` — Retrieve a thread of messages posted to a conversation.
- `conversationsSetPurpose` — Sets the purpose for a conversation.
- `conversationsSetTopic` — Sets the topic for a conversation.
- `conversationsUnarchive` — Reverses conversation archival.
- `dialogOpen` — Open a dialog with a user.
- `dndEndDnd` — Ends the current user's Do Not Disturb session immediately.
- `dndEndSnooze` — Ends the current user's snooze mode immediately.
- `dndInfo` — Retrieves a user's current Do Not Disturb status.
- `dndSetSnooze` — Turns on Do Not Disturb mode for the current user, or changes its duration.
- `dndTeamInfo` — Retrieves the Do Not Disturb status for up to 50 users on a team.
- `emojiList` — Lists custom emoji for a team.
- `filesCommentsDelete` — Deletes an existing comment on a file.
- `filesDelete` — Deletes a file.
- `filesInfo` — Gets information about a file.
- `filesList` — List for a team, in a channel, or from a user with applied filters.
- `filesRemoteAdd` — Adds a file from a remote service.
- `filesRemoteInfo` — Retrieve information about a remote file added to Slack.
- `filesRemoteList` — Retrieve information about a remote file added to Slack.
- `filesRemoteRemove` — Remove a remote file.
- `filesRemoteShare` — Share a remote file into a channel.
- `filesRemoteUpdate` — Updates an existing remote file.
- `filesRevokePublicURL` — Revokes public/external sharing access for a file.
- `filesSharedPublicURL` — Enables a file for public/external sharing.
- `filesUpload` — Uploads or creates a file.
- `migrationExchange` — For Enterprise Grid workspaces, map local user IDs to global user IDs.
- `oauthAccess` — Exchanges a temporary OAuth verifier code for an access token.
- `oauthToken` — Exchanges a temporary OAuth verifier code for a workspace token.
- `oauthV2Access` — Exchanges a temporary OAuth verifier code for an access token.
- `pinsAdd` — Pins an item to a channel.
- `pinsList` — Lists items pinned to a channel.
- `pinsRemove` — Un-pins an item from a channel.
- `reactionsAdd` — Adds a reaction to an item.
- `reactionsGet` — Gets reactions for an item.
- `reactionsList` — Lists reactions made by a user.
- `reactionsRemove` — Removes a reaction from an item.
- `remindersAdd` — Creates a reminder.
- `remindersComplete` — Marks a reminder as complete.
- `remindersDelete` — Deletes a reminder.
- `remindersInfo` — Gets information about a reminder.
- `remindersList` — Lists all reminders created by or for a given user.
- `rtmConnect` — Starts a Real Time Messaging session.
- `searchMessages` — Searches for messages matching a query.
- `starsAdd` — Adds a star to an item.
- `starsList` — Lists stars for a user.
- `starsRemove` — Removes a star from an item.
- `teamAccessLogs` — Gets the access logs for the current team.
- `teamBillableInfo` — Gets billable users information for the current team.
- `teamInfo` — Gets information about the current team.
- `teamIntegrationLogs` — Gets the integration logs for the current team.
- `teamProfileGet` — Retrieve a team's profile.
- `usergroupsCreate` — Create a User Group.
- `usergroupsDisable` — Disable an existing User Group.
- `usergroupsEnable` — Enable a User Group.
- `usergroupsList` — List all User Groups for a team.
- `usergroupsUpdate` — Update an existing User Group.
- `usergroupsUsersList` — List all users in a User Group.
- `usergroupsUsersUpdate` — Update the list of users for a User Group.
- `usersConversations` — List conversations the calling user may access.
- `usersDeletePhoto` — Delete the user profile photo.
- `usersGetPresence` — Gets user presence information.
- `usersIdentity` — Get a user's identity.
- `usersInfo` — Gets information about a user.
- `usersList` — Lists all users in a Slack team.
- `usersLookupByEmail` — Find a user with an email address.
- `usersProfileGet` — Retrieves a user's profile information.
- `usersProfileSet` — Set the profile information for a user.
- `usersSetActive` — Marked a user as active. Deprecated and non-functional.
- `usersSetPhoto` — Set the user profile photo.
- `usersSetPresence` — Manually sets user presence.
- `viewsOpen` — Open a view for a user.
- `viewsPublish` — Publish a static view for a User.
- `viewsPush` — Push a view onto the stack of a root view.
- `viewsUpdate` — Update an existing view.
- `workflowsStepCompleted` — Indicate that an app's step in a workflow completed execution.
- `workflowsStepFailed` — Indicate that an app's step in a workflow failed to execute.
- `workflowsUpdateStep` — Update the configuration for a workflow extension step.

</details>
