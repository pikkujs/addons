# @pikku/addon-dropbox

Dropbox integration for Pikku.

## Use it

```bash
bun add @pikku/addon-dropbox
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'dropbox', package: '@pikku/addon-dropbox' })
```

## Secrets

- `DROPBOX_OAUTH_APP` — OAuth2 app client id and secret for Dropbox.

## Variables

- `DROPBOX_BASE_URL` — The base URL for the Dropbox API.

## Credentials

Each user connects their own.

- `dropbox` — Dropbox integration for Pikku.

## Functions

<details>
<summary>All 135 functions</summary>

- `authTokenFromOauth1` — Creates an OAuth 2.0 access token from the supplied OAuth 1.0 access token.
- `authTokenRevoke` — Disables the access token used to authenticate the call.
- `filePropertiesPropertiesAdd` — Add property groups to a Dropbox file. See :route:`templates/add_for_user` or :route:`templates/add_for_team` to create new templates.
- `filePropertiesPropertiesOverwrite` — Overwrite property groups associated with a file. This endpoint should be used instead of :route:`properties/update` when property groups are being updated via a "snapshot" instead of via a "delta". In other words, this endpoint will delete all omitted fields from a property group, whereas :route:`properties/update` will only delete fields that are explicitly marked for deletion.
- `filePropertiesPropertiesRemove` — Permanently removes the specified property group from the file. To remove specific property field key value pairs, see :route:`properties/update`. To update a template, see :route:`templates/update_for_user` or :route:`templates/update_for_team`. To remove a template, see :route:`templates/remove_for_user` or :route:`templates/remove_for_team`.
- `filePropertiesPropertiesSearchContinue` — Once a cursor has been retrieved from :route:`properties/search`, use this to paginate through all search results.
- `filePropertiesPropertiesSearch` — Search across property templates for particular property field values.
- `filePropertiesPropertiesUpdate` — Add, update or remove properties associated with the supplied file and templates. This endpoint should be used instead of :route:`properties/overwrite` when property groups are being updated via a "delta" instead of via a "snapshot" . In other words, this endpoint will not delete any omitted fields from a property group, whereas :route:`properties/overwrite` will delete any fields that are omitted from a property group.
- `filePropertiesTemplatesAddForTeam` — Add a template associated with a team. See :route:`properties/add` to add properties to a file or folder. Note: this endpoint will create team-owned templates.
- `filePropertiesTemplatesAddForUser` — Add a template associated with a user. See :route:`properties/add` to add properties to a file. This endpoint can't be called on a team member or admin's behalf.
- `filePropertiesTemplatesGetForTeam` — Get the schema for a specified template.
- `filePropertiesTemplatesGetForUser` — Get the schema for a specified template. This endpoint can't be called on a team member or admin's behalf.
- `filePropertiesTemplatesListForTeam` — Get the template identifiers for a team. To get the schema of each template use :route:`templates/get_for_team`.
- `filePropertiesTemplatesListForUser` — Get the template identifiers for a team. To get the schema of each template use :route:`templates/get_for_user`. This endpoint can't be called on a team member or admin's behalf.
- `filePropertiesTemplatesRemoveForTeam` — Permanently removes the specified template created from :route:`templates/add_for_user`. All properties associated with the template will also be removed. This action cannot be undone.
- `filePropertiesTemplatesRemoveForUser` — Permanently removes the specified template created from :route:`templates/add_for_user`. All properties associated with the template will also be removed. This action cannot be undone.
- `filePropertiesTemplatesUpdateForTeam` — Update a template associated with a team. This route can update the template name, the template description and add optional properties to templates.
- `filePropertiesTemplatesUpdateForUser` — Update a template associated with a user. This route can update the template name, the template description and add optional properties to templates. This endpoint can't be called on a team member or admin's behalf.
- `fileRequestsCreate` — Creates a file request for this user.
- `fileRequestsGet` — Returns the specified file request.
- `fileRequestsList` — Returns a list of file requests owned by this user. For apps with the app folder permission, this will only return file requests with destinations in the app folder.
- `fileRequestsUpdate` — Update a file request.
- `filesAlphaGetMetadata` — Returns the metadata for a file or folder. This is an alpha endpoint compatible with the properties API. Note: Metadata for the root folder is unsupported.
- `filesAlphaUpload` — Create a new file with the contents provided in the request. Note that this endpoint is part of the properties API alpha and is slightly different from :route:`upload`. Do not use this to upload a file larger than 150 MB. Instead, create an upload session with :route:`upload_session/start`.
- `filesCopyBatchCheck` — Returns the status of an asynchronous job for :route:`copy_batch`. If success, it returns list of results for each entry.
- `filesCopyBatch` — Copy multiple files or folders to different locations at once in the user's Dropbox. If :field:`RelocationBatchArg.allow_shared_folder` is false, this route is atomic. If on entry failes, the whole transaction will abort. If :field:`RelocationBatchArg.allow_shared_folder` is true, not atomicity is guaranteed, but you will be able to copy the contents of shared folders to new locations. This route will return job ID immediately and do the async copy job in background. Please use :route:`copy_batch/check` to check the job status.
- `filesCopyReferenceGet` — Get a copy reference to a file or folder. This reference string can be used to save that file or folder to another user's Dropbox by passing it to :route:`copy_reference/save`.
- `filesCopyReferenceSave` — Save a copy reference returned by :route:`copy_reference/get` to the user's Dropbox.
- `filesCopyV2` — Copy a file or folder to a different location in the user's Dropbox. If the source path is a folder all its contents will be copied.
- `filesCopy` — Copy a file or folder to a different location in the user's Dropbox. If the source path is a folder all its contents will be copied.
- `filesCreateFolderBatchCheck` — Returns the status of an asynchronous job for :route:`create_folder_batch`. If success, it returns list of result for each entry.
- `filesCreateFolderBatch` — Create multiple folders at once. This route is asynchronous for large batches, which returns a job ID immediately and runs the create folder batch asynchronously. Otherwise, creates the folders and returns the result synchronously for smaller inputs. You can force asynchronous behaviour by using the :field:`CreateFolderBatchArg.force_async` flag. Use :route:`create_folder_batch/check` to check the job status.
- `filesCreateFolderV2` — Create a folder at a given path.
- `filesCreateFolder` — Create a folder at a given path.
- `filesDeleteBatchCheck` — Returns the status of an asynchronous job for :route:`delete_batch`. If success, it returns list of result for each entry.
- `filesDeleteBatch` — Delete multiple files/folders at once. This route is asynchronous, which returns a job ID immediately and runs the delete batch asynchronously. Use :route:`delete_batch/check` to check the job status.
- `filesDeleteV2` — Delete the file or folder at a given path. If the path is a folder, all its contents will be deleted too. A successful response indicates that the file or folder was deleted. The returned metadata will be the corresponding :type:`FileMetadata` or :type:`FolderMetadata` for the item at time of deletion, and not a :type:`DeletedMetadata` object.
- `filesDelete` — Delete the file or folder at a given path. If the path is a folder, all its contents will be deleted too. A successful response indicates that the file or folder was deleted. The returned metadata will be the corresponding :type:`FileMetadata` or :type:`FolderMetadata` for the item at time of deletion, and not a :type:`DeletedMetadata` object.
- `filesDownloadZip` — Download a folder from the user's Dropbox, as a zip file. The folder must be less than 1 GB in size and have fewer than 10,000 total files. The input cannot be a single file.
- `filesDownload` — Download a file from a user's Dropbox.
- `filesGetMetadata` — Returns the metadata for a file or folder. Note: Metadata for the root folder is unsupported.
- `filesGetPreview` — Get a preview for a file. Currently, PDF previews are generated for files with the following extensions: .ai, .doc, .docm, .docx, .eps, .odp, .odt, .pps, .ppsm, .ppsx, .ppt, .pptm, .pptx, .rtf. HTML previews are generated for files with the following extensions: .csv, .ods, .xls, .xlsm, .xlsx. Other formats will return an unsupported extension error.
- `filesGetTemporaryLink` — Get a temporary link to stream content of a file. This link will expire in four hours and afterwards you will get 410 Gone. Content-Type of the link is determined automatically by the file's mime type.
- `filesGetThumbnailBatch` — Get thumbnails for a list of images. We allow up to 25 thumbnails in a single batch. This method currently supports files with the following file extensions: jpg, jpeg, png, tiff, tif, gif and bmp. Photos that are larger than 20MB in size won't be converted to a thumbnail.
- `filesGetThumbnail` — Get a thumbnail for an image. This method currently supports files with the following file extensions: jpg, jpeg, png, tiff, tif, gif and bmp. Photos that are larger than 20MB in size won't be converted to a thumbnail.
- `filesListFolderContinue` — Once a cursor has been retrieved from :route:`list_folder`, use this to paginate through all files and retrieve updates to the folder, following the same rules as documented for :route:`list_folder`.
- `filesListFolderGetLatestCursor` — A way to quickly get a cursor for the folder's state. Unlike :route:`list_folder`, :route:`list_folder/get_latest_cursor` doesn't return any entries. This endpoint is for app which only needs to know about new files and modifications and doesn't need to know about files that already exist in Dropbox.
- `filesListFolderLongpoll` — A longpoll endpoint to wait for changes on an account. In conjunction with :route:`list_folder/continue`, this call gives you a low-latency way to monitor an account for file changes. The connection will block until there are changes available or a timeout occurs. This endpoint is useful mostly for client-side apps. If you're looking for server-side notifications, check out our :link:`webhooks documentation https://www.dropbox.com/developers/reference/webhooks`.
- `filesListFolder` — Starts returning the contents of a folder. If the result's :field:`ListFolderResult.has_more` field is :val:`true`, call :route:`list_folder/continue` with the returned :field:`ListFolderResult.cursor` to retrieve more entries. If you're using :field:`ListFolderArg.recursive` set to :val:`true` to keep a local cache of the contents of a Dropbox account, iterate through each entry in order and process them as follows to keep your local state in sync: For each :type:`FileMetadata`, store the new entry at the given path in your local state. If the required parent folders don't exist yet, create them. If there's already something else at the given path, replace it and remove all its children. For each :type:`FolderMetadata`, store the new entry at the given path in your local state. If the required parent folders don't exist yet, create them. If there's already something else at the given path, replace it but leave the children as they are. Check the new entry's :field:`FolderSharingInfo.read_only` and set all its children's read-only statuses to match. For each :type:`DeletedMetadata`, if your local state has something at the given path, remove it and all its children. If there's nothing at the given path, ignore this entry. Note: :type:`auth.RateLimitError` may be returned if multiple :route:`list_folder` or :route:`list_folder/continue` calls with same parameters are made simultaneously by same API app for same user. If your app implements retry logic, please hold off the retry until the previous request finishes.
- `filesListRevisions` — Returns revisions for files based on a file path or a file id. The file path or file id is identified from the latest file entry at the given file path or id. This end point allows your app to query either by file path or file id by setting the mode parameter appropriately. In the :field:`ListRevisionsMode.path` (default) mode, all revisions at the same file path as the latest file entry are returned. If revisions with the same file id are desired, then mode must be set to :field:`ListRevisionsMode.id`. The :field:`ListRevisionsMode.id` mode is useful to retrieve revisions for a given file across moves or renames.
- `filesMoveBatchCheck` — Returns the status of an asynchronous job for :route:`move_batch`. If success, it returns list of results for each entry.
- `filesMoveBatch` — Move multiple files or folders to different locations at once in the user's Dropbox. This route is 'all or nothing', which means if one entry fails, the whole transaction will abort. This route will return job ID immediately and do the async moving job in background. Please use :route:`move_batch/check` to check the job status.
- `filesMoveV2` — Move a file or folder to a different location in the user's Dropbox. If the source path is a folder all its contents will be moved.
- `filesMove` — Move a file or folder to a different location in the user's Dropbox. If the source path is a folder all its contents will be moved.
- `filesPermanentlyDelete` — Permanently delete the file or folder at a given path (see https://www.dropbox.com/en/help/40). Note: This endpoint is only available for Dropbox Business apps.
- `filesPropertiesAdd`
- `filesPropertiesOverwrite`
- `filesPropertiesRemove`
- `filesPropertiesTemplateGet`
- `filesPropertiesTemplateList`
- `filesPropertiesUpdate`
- `filesRestore` — Restore a file to a specific revision.
- `filesSaveUrlCheckJobStatus` — Check the status of a :route:`save_url` job.
- `filesSaveUrl` — Save a specified URL into a file in user's Dropbox. If the given path already exists, the file will be renamed to avoid the conflict (e.g. myfile (1).txt).
- `filesSearch` — Searches for files and folders. Note: Recent changes may not immediately be reflected in search results due to a short delay in indexing.
- `filesUploadSessionAppendV2` — Append more data to an upload session. When the parameter close is set, this call will close the session. A single request should not upload more than 150 MB. The maximum size of a file one can upload to an upload session is 350 GB.
- `filesUploadSessionAppend` — Append more data to an upload session. A single request should not upload more than 150 MB. The maximum size of a file one can upload to an upload session is 350 GB.
- `filesUploadSessionFinishBatchCheck` — Returns the status of an asynchronous job for :route:`upload_session/finish_batch`. If success, it returns list of result for each entry.
- `filesUploadSessionFinishBatch` — This route helps you commit many files at once into a user's Dropbox. Use :route:`upload_session/start` and :route:`upload_session/append_v2` to upload file contents. We recommend uploading many files in parallel to increase throughput. Once the file contents have been uploaded, rather than calling :route:`upload_session/finish`, use this route to finish all your upload sessions in a single request. :field:`UploadSessionStartArg.close` or :field:`UploadSessionAppendArg.close` needs to be true for the last :route:`upload_session/start` or :route:`upload_session/append_v2` call. The maximum size of a file one can upload to an upload session is 350 GB. This route will return a job_id immediately and do the async commit job in background. Use :route:`upload_session/finish_batch/check` to check the job status. For the same account, this route should be executed serially. That means you should not start the next job before current job finishes. We allow up to 1000 entries in a single request.
- `filesUploadSessionFinish` — Finish an upload session and save the uploaded data to the given file path. A single request should not upload more than 150 MB. The maximum size of a file one can upload to an upload session is 350 GB.
- `filesUploadSessionStart` — Upload sessions allow you to upload a single file in one or more requests, for example where the size of the file is greater than 150 MB. This call starts a new upload session with the given data. You can then use :route:`upload_session/append_v2` to add more data and :route:`upload_session/finish` to save all the data to a file in Dropbox. A single request should not upload more than 150 MB. The maximum size of a file one can upload to an upload session is 350 GB. An upload session can be used for a maximum of 48 hours. Attempting to use an :field:`UploadSessionStartResult.session_id` with :route:`upload_session/append_v2` or :route:`upload_session/finish` more than 48 hours after its creation will return a :field:`UploadSessionLookupError.not_found`.
- `filesUpload` — Create a new file with the contents provided in the request. Do not use this to upload a file larger than 150 MB. Instead, create an upload session with :route:`upload_session/start`.
- `paperDocsArchive` — Marks the given Paper doc as archived. Note: This action can be performed or undone by anyone with edit permissions to the doc.
- `paperDocsCreate` — Creates a new Paper doc with the provided content.
- `paperDocsDownload` — Exports and downloads Paper doc either as HTML or markdown.
- `paperDocsFolderUsersListContinue` — Once a cursor has been retrieved from :route:`docs/folder_users/list`, use this to paginate through all users on the Paper folder.
- `paperDocsFolderUsersList` — Lists the users who are explicitly invited to the Paper folder in which the Paper doc is contained. For private folders all users (including owner) shared on the folder are listed and for team folders all non-team users shared on the folder are returned.
- `paperDocsGetFolderInfo` — Retrieves folder information for the given Paper doc. This includes: - folder sharing policy; permissions for subfolders are set by the top-level folder. - full 'filepath', i.e. the list of folders (both folderId and folderName) from the root folder to the folder directly containing the Paper doc. Note: If the Paper doc is not in any folder (aka unfiled) the response will be empty.
- `paperDocsListContinue` — Once a cursor has been retrieved from :route:`docs/list`, use this to paginate through all Paper doc.
- `paperDocsList` — Return the list of all Paper docs according to the argument specifications. To iterate over through the full pagination, pass the cursor to :route:`docs/list/continue`.
- `paperDocsPermanentlyDelete` — Permanently deletes the given Paper doc. This operation is final as the doc cannot be recovered. Note: This action can be performed only by the doc owner.
- `paperDocsSharingPolicyGet` — Gets the default sharing policy for the given Paper doc.
- `paperDocsSharingPolicySet` — Sets the default sharing policy for the given Paper doc. The default 'team_sharing_policy' can be changed only by teams, omit this field for personal accounts. Note: 'public_sharing_policy' cannot be set to the value 'disabled' because this setting can be changed only via the team admin console.
- `paperDocsUpdate` — Updates an existing Paper doc with the provided content.
- `paperDocsUsersAdd` — Allows an owner or editor to add users to a Paper doc or change their permissions using their email address or Dropbox account ID. Note: The Doc owner's permissions cannot be changed.
- `paperDocsUsersListContinue` — Once a cursor has been retrieved from :route:`docs/users/list`, use this to paginate through all users on the Paper doc.
- `paperDocsUsersList` — Lists all users who visited the Paper doc or users with explicit access. This call excludes users who have been removed. The list is sorted by the date of the visit or the share date. The list will include both users, the explicitly shared ones as well as those who came in using the Paper url link.
- `paperDocsUsersRemove` — Allows an owner or editor to remove users from a Paper doc using their email address or Dropbox account ID. Note: Doc owner cannot be removed.
- `sharingAddFileMember` — Adds specified members to a file.
- `sharingAddFolderMember` — Allows an owner or editor (if the ACL update policy allows) of a shared folder to add another member. For the new member to get access to all the functionality for this folder, you will need to call :route:`mount_folder` on their behalf. Apps must have full Dropbox access to use this endpoint.
- `sharingChangeFileMemberAccess` — Identical to update_file_member but with less information returned.
- `sharingCheckJobStatus` — Returns the status of an asynchronous job. Apps must have full Dropbox access to use this endpoint.
- `sharingCheckRemoveMemberJobStatus` — Returns the status of an asynchronous job for sharing a folder. Apps must have full Dropbox access to use this endpoint.
- `sharingCheckShareJobStatus` — Returns the status of an asynchronous job for sharing a folder. Apps must have full Dropbox access to use this endpoint.
- `sharingCreateSharedLinkWithSettings` — Create a shared link with custom settings. If no settings are given then the default visibility is :field:`RequestedVisibility.public` (The resolved visibility, though, may depend on other aspects such as team and shared folder settings).
- `sharingCreateSharedLink` — Create a shared link. If a shared link already exists for the given path, that link is returned. Note that in the returned :type:`PathLinkMetadata`, the :field:`PathLinkMetadata.url` field is the shortened URL if :field:`CreateSharedLinkArg.short_url` argument is set to :val:`true`. Previously, it was technically possible to break a shared link by moving or renaming the corresponding file or folder. In the future, this will no longer be the case, so your app shouldn't rely on this behavior. Instead, if your app needs to revoke a shared link, use :route:`revoke_shared_link`.
- `sharingGetFileMetadataBatch` — Returns shared file metadata.
- `sharingGetFileMetadata` — Returns shared file metadata.
- `sharingGetFolderMetadata` — Returns shared folder metadata by its folder ID. Apps must have full Dropbox access to use this endpoint.
- `sharingGetSharedLinkFile` — Download the shared link's file from a user's Dropbox.
- `sharingGetSharedLinkMetadata` — Get the shared link's metadata.
- `sharingGetSharedLinks` — Returns a list of :type:`LinkMetadata` objects for this user, including collection links. If no path is given, returns a list of all shared links for the current user, including collection links, up to a maximum of 1000 links. If a non-empty path is given, returns a list of all shared links that allow access to the given path. Collection links are never returned in this case. Note that the url field in the response is never the shortened URL.
- `sharingListFileMembersBatch` — Get members of multiple files at once. The arguments to this route are more limited, and the limit on query result size per file is more strict. To customize the results more, use the individual file endpoint. Inherited users and groups are not included in the result, and permissions are not returned for this endpoint.
- `sharingListFileMembersContinue` — Once a cursor has been retrieved from :route:`list_file_members` or :route:`list_file_members/batch`, use this to paginate through all shared file members.
- `sharingListFileMembers` — Use to obtain the members who have been invited to a file, both inherited and uninherited members.
- `sharingListFolderMembersContinue` — Once a cursor has been retrieved from :route:`list_folder_members`, use this to paginate through all shared folder members. Apps must have full Dropbox access to use this endpoint.
- `sharingListFolderMembers` — Returns shared folder membership by its folder ID. Apps must have full Dropbox access to use this endpoint.
- `sharingListFoldersContinue` — Once a cursor has been retrieved from :route:`list_folders`, use this to paginate through all shared folders. The cursor must come from a previous call to :route:`list_folders` or :route:`list_folders/continue`. Apps must have full Dropbox access to use this endpoint.
- `sharingListFolders` — Return the list of all shared folders the current user has access to. Apps must have full Dropbox access to use this endpoint.
- `sharingListMountableFoldersContinue` — Once a cursor has been retrieved from :route:`list_mountable_folders`, use this to paginate through all mountable shared folders. The cursor must come from a previous call to :route:`list_mountable_folders` or :route:`list_mountable_folders/continue`. Apps must have full Dropbox access to use this endpoint.
- `sharingListMountableFolders` — Return the list of all shared folders the current user can mount or unmount. Apps must have full Dropbox access to use this endpoint.
- `sharingListReceivedFilesContinue` — Get more results with a cursor from :route:`list_received_files`.
- `sharingListReceivedFiles` — Returns a list of all files shared with current user. Does not include files the user has received via shared folders, and does not include unclaimed invitations.
- `sharingListSharedLinks` — List shared links of this user. If no path is given, returns a list of all shared links for the current user. If a non-empty path is given, returns a list of all shared links that allow access to the given path - direct links to the given path and links to parent folders of the given path. Links to parent folders can be suppressed by setting direct_only to true.
- `sharingModifySharedLinkSettings` — Modify the shared link's settings. If the requested visibility conflict with the shared links policy of the team or the shared folder (in case the linked file is part of a shared folder) then the :field:`LinkPermissions.resolved_visibility` of the returned :type:`SharedLinkMetadata` will reflect the actual visibility of the shared link and the :field:`LinkPermissions.requested_visibility` will reflect the requested visibility.
- `sharingMountFolder` — The current user mounts the designated folder. Mount a shared folder for a user after they have been added as a member. Once mounted, the shared folder will appear in their Dropbox. Apps must have full Dropbox access to use this endpoint.
- `sharingRelinquishFileMembership` — The current user relinquishes their membership in the designated file. Note that the current user may still have inherited access to this file through the parent folder. Apps must have full Dropbox access to use this endpoint.
- `sharingRelinquishFolderMembership` — The current user relinquishes their membership in the designated shared folder and will no longer have access to the folder. A folder owner cannot relinquish membership in their own folder. This will run synchronously if leave_a_copy is false, and asynchronously if leave_a_copy is true. Apps must have full Dropbox access to use this endpoint.
- `sharingRemoveFileMember2` — Removes a specified member from the file.
- `sharingRemoveFileMember` — Identical to remove_file_member_2 but with less information returned.
- `sharingRemoveFolderMember` — Allows an owner or editor (if the ACL update policy allows) of a shared folder to remove another member. Apps must have full Dropbox access to use this endpoint.
- `sharingRevokeSharedLink` — Revoke a shared link. Note that even after revoking a shared link to a file, the file may be accessible if there are shared links leading to any of the file parent folders. To list all shared links that enable access to a specific file, you can use the :route:`list_shared_links` with the file as the :field:`ListSharedLinksArg.path` argument.
- `sharingSetAccessInheritance` — Change the inheritance policy of an existing Shared Folder. Only permitted for shared folders in a shared team root. If a :field:`ShareFolderLaunch.async_job_id` is returned, you'll need to call :route:`check_share_job_status` until the action completes to get the metadata for the folder.
- `sharingShareFolder` — Share a folder with collaborators. Most sharing will be completed synchronously. Large folders will be completed asynchronously. To make testing the async case repeatable, set `ShareFolderArg.force_async`. If a :field:`ShareFolderLaunch.async_job_id` is returned, you'll need to call :route:`check_share_job_status` until the action completes to get the metadata for the folder. Apps must have full Dropbox access to use this endpoint.
- `sharingTransferFolder` — Transfer ownership of a shared folder to a member of the shared folder. User must have :field:`AccessLevel.owner` access to the shared folder to perform a transfer. Apps must have full Dropbox access to use this endpoint.
- `sharingUnmountFolder` — The current user unmounts the designated folder. They can re-mount the folder at a later time using :route:`mount_folder`. Apps must have full Dropbox access to use this endpoint.
- `sharingUnshareFile` — Remove all members from this file. Does not remove inherited members.
- `sharingUnshareFolder` — Allows a shared folder owner to unshare the folder. You'll need to call :route:`check_job_status` to determine if the action has completed successfully. Apps must have full Dropbox access to use this endpoint.
- `sharingUpdateFileMember` — Changes a member's access on a shared file.
- `sharingUpdateFolderMember` — Allows an owner or editor of a shared folder to update another member's permissions. Apps must have full Dropbox access to use this endpoint.
- `sharingUpdateFolderPolicy` — Update the sharing policies for a shared folder. User must have :field:`AccessLevel.owner` access to the shared folder to update its policies. Apps must have full Dropbox access to use this endpoint.
- `usersGetAccountBatch` — Get information about multiple user accounts. At most 300 accounts may be queried per request.
- `usersGetAccount` — Get information about a user's account.
- `usersGetCurrentAccount` — Get information about the current user's account.
- `usersGetSpaceUsage` — Get the space usage information for the current user's account.

</details>
