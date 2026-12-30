# @pikku/addon-notion

Notion integration for Pikku.

## Use it

```bash
bun add @pikku/addon-notion
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'notion', package: '@pikku/addon-notion' })
```

## Variables

- `NOTION_BASE_URL` — The base URL for the Notion API.

## Functions

<details>
<summary>All 48 functions</summary>

- `completeFileUpload` — Complete a multi-part file upload.
- `createAComment` — Create a comment.
- `createADatabase` — Create a data source.
- `createAToken` — Exchange an authorization code for an access and refresh token.
- `createDatabase` — Create a database.
- `createFile` — Create a file upload.
- `createViewQuery` — Create a view query.
- `createView` — Create a view.
- `deleteABlock` — Delete a block.
- `deleteAComment` — Delete a comment.
- `deleteViewQuery` — Delete a view query.
- `deleteView` — Delete a view.
- `getBlockChildren` — Retrieve block children.
- `getSelf` — Retrieve your token's bot user.
- `getUser` — Retrieve a user.
- `getUsers` — List all users.
- `getViewQueryResults` — Get view query results.
- `introspectToken` — Introspect a token.
- `listComments` — List comments.
- `listCustomEmojis` — List custom emojis.
- `listDataSourceTemplates` — List templates in a data source.
- `listFileUploads` — List file uploads.
- `listViews` — List views.
- `movePage` — Move a page.
- `patchBlockChildren` — Append block children.
- `patchPage` — Update page.
- `postDatabaseQuery` — Query a data source.
- `postPage` — Create a page.
- `postSearch` — Search by title.
- `queryMeetingNotes` — Query meeting notes.
- `retrieveABlock` — Retrieve a block.
- `retrieveADataSource` — Retrieve a data source.
- `retrieveAPageProperty` — Retrieve a page property item.
- `retrieveAPage` — Retrieve a page.
- `retrieveAView` — Retrieve a view.
- `retrieveAsyncTask` — Retrieve an async task.
- `retrieveComment` — Retrieve a comment.
- `retrieveDatabase` — Retrieve a database.
- `retrieveFileUpload` — Retrieve a file upload.
- `retrievePageMarkdown` — Retrieve a page as markdown.
- `revokeToken` — Revoke a token.
- `updateABlock` — Update a block.
- `updateAComment` — Update a comment.
- `updateADataSource` — Update a data source.
- `updateAView` — Update a view.
- `updateDatabase` — Update a database.
- `updatePageMarkdown` — Update a page's content as markdown.
- `uploadFile` — Upload a file.

</details>
