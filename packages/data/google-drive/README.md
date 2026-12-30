# @pikku/addon-google-drive

Google Drive integration for Pikku.

## Use it

```bash
bun add @pikku/addon-google-drive
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-drive', package: '@pikku/addon-google-drive' })
```

## Secrets

- `GOOGLE_DRIVE_OAUTH_APP` — OAuth2 app client id and secret for Google Drive. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_DRIVE_BASE_URL` — The base URL for the Google Drive API.

## Credentials

Each user connects their own.

- `googleDrive` — Connects a Google account so this app can use Google Drive. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Shared credentials

Connected once for the whole app.

- `googleDriveWebhookSecret` — The token given when the push channel was opened.

## Functions

<details>
<summary>All 49 functions</summary>

- `aboutGet` — Gets information about the user, the user's Drive, and system capabilities.
- `changesGetStartPageToken` — Gets the starting pageToken for listing future changes.
- `changesList` — Lists the changes for a user or shared drive.
- `changesWatch` — Subscribes to changes for a user. To use this method, you must include the pageToken query parameter.
- `channelsStop` — Stop watching resources through this channel.
- `commentsCreate` — Creates a comment on a file.
- `commentsDelete` — Deletes a comment.
- `commentsGet` — Gets a comment by ID.
- `commentsList` — Lists a file's comments.
- `commentsUpdate` — Updates a comment with patch semantics.
- `drivesCreate` — Creates a shared drive.
- `drivesDelete` — Permanently deletes a shared drive for which the user is an organizer. The shared drive cannot contain any untrashed items.
- `drivesGet` — Gets a shared drive's metadata by ID.
- `drivesHide` — Hides a shared drive from the default view.
- `drivesList` — Lists the user's shared drives.
- `drivesUnhide` — Restores a shared drive to the default view.
- `drivesUpdate` — Updates the metadata for a shared drive.
- `filesCopy` — Creates a copy of a file and applies any requested updates with patch semantics. Folders cannot be copied.
- `filesCreate` — Creates a file.
- `filesDelete` — Permanently deletes a file owned by the user without moving it to the trash. If the file belongs to a shared drive the user must be an organizer on the parent. If the target is a folder, all descendants owned by the user are also deleted.
- `filesEmptyTrash` — Permanently deletes all of the user's trashed files.
- `filesExport` — Exports a Google Workspace document to the requested MIME type and returns exported byte content. Note that the exported content is limited to 10MB.
- `filesGenerateIds` — Generates a set of file IDs which can be provided in create or copy requests.
- `filesGet` — Gets a file's metadata or content by ID.
- `filesListLabels` — Lists the labels on a file.
- `filesList` — Lists or searches files.
- `filesModifyLabels` — Modifies the set of labels on a file.
- `filesUpdate` — Updates a file's metadata and/or content. When calling this method, only populate fields in the request that you want to modify. When updating fields, some fields might change automatically, such as modifiedDate. This method supports patch semantics.
- `filesWatch` — Subscribes to changes to a file.
- `googleDriveWebhookReceive` — Read a Google Drive webhook into trigger events.
- `permissionsCreate` — Creates a permission for a file or shared drive. For more information on creating permissions, see Share files, folders & drives.
- `permissionsDelete` — Deletes a permission.
- `permissionsGet` — Gets a permission by ID.
- `permissionsList` — Lists a file's or shared drive's permissions.
- `permissionsUpdate` — Updates a permission with patch semantics.
- `repliesCreate` — Creates a reply to a comment.
- `repliesDelete` — Deletes a reply.
- `repliesGet` — Gets a reply by ID.
- `repliesList` — Lists a comment's replies.
- `repliesUpdate` — Updates a reply with patch semantics.
- `revisionsDelete` — Permanently deletes a file version. You can only delete revisions for files with binary content in Google Drive, like images or videos. Revisions for other files, like Google Docs or Sheets, and the last remaining file version can't be deleted.
- `revisionsGet` — Gets a revision's metadata or content by ID.
- `revisionsList` — Lists a file's revisions.
- `revisionsUpdate` — Updates a revision with patch semantics.
- `teamdrivesCreate` — Deprecated use drives.create instead.
- `teamdrivesDelete` — Deprecated use drives.delete instead.
- `teamdrivesGet` — Deprecated use drives.get instead.
- `teamdrivesList` — Deprecated use drives.list instead.
- `teamdrivesUpdate` — Deprecated use drives.update instead.

</details>
