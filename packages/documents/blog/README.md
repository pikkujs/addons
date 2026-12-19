# @pikku/addon-blog

A blog for sites that bring their own pages, stored in the application's own
database. The addon owns the tables, the rules about what is public and a Pikku
Studio screen for writing and moderating. The public site is the application's:
it calls the functions and renders the result. No third-party service is used.

## Functions

Every paged function takes `limit` and `offset` (0 to 100000) and returns
`total`, `limit` and `offset` with its list.

Public, no session:

| Function | Input | Output |
| --- | --- | --- |
| `listPublishedPosts` | `tag?`, `language?`, `author?` (exact author name), `limit?` (1-50, default 10), `offset?` | `posts` without bodies, newest first |
| `getPublishedPost` | `slug` with `language`, or `originalPath` | one post with its markdown `body` and `updatedAt` |
| `listTags` | `language?`, `limit?` (1-500, default 100), `offset?` | `tags`, each with the number of public posts |
| `getRssFeed` | `language?`, `tag?`, `limit?` (1-50, default 20) | `contentType`, `content` |
| `listComments` | `postId`, `limit?` (1-100, default 50), `offset?` | approved `comments` (`id`, `name`, `body`, `createdAt`), oldest first |
| `createComment` | `postId`, `name`, `email`, `body` | `id`, `status`. Not exposed over `/rpc`, see [Comments and spam](#comments-and-spam) |

A public post has `id`, `language`, `slug`, `title`, `summary`, `coverImage`,
`authorName`, `tags`, `publishedAt`, `originalPath` and `commentsEnabled`. It
never has the author's user id.

Behind the `blog:manage` scope:

| Function | Input | Output |
| --- | --- | --- |
| `createPost` | `language`, `slug`, `title`, `body`, and optionally `summary`, `coverImage`, `authorId`, `authorName`, `originalPath`, `tags`, `commentsEnabled`, `commentsModerated` | the post, as a draft |
| `updatePost` | `id` and any field of `createPost`. A field left out keeps its value, `null` clears an optional one | the post |
| `publishPost` | `id`, `publishedAt?` (UTC instant) | the post |
| `unpublishPost` | `id` | the post, as a draft with no date |
| `deletePost` | `id` | `deleted`. Its tags and comments go with it |
| `getPost` | `id` | the post, whatever its status |
| `listAllPosts` | `status?`, `language?`, `tag?`, `authorId?`, `limit?` (1-100, default 20), `offset?` | `posts` without bodies |
| `listAllComments` | `status?` (`pending` is the queue), `postId?`, `limit?` (1-100, default 50), `offset?` | `comments` with `email` |
| `approveComment`, `rejectComment` | `id` | the comment |
| `deleteComment` | `id` | `deleted` |

## Wiring

Wire the addon under the name `blog`. Its tables start with `blog_`, and
`pikku db generate` refuses an addon wired under a name its tables are not
prefixed with.

```ts
wireAddon({ name: 'blog', package: '@pikku/addon-blog' })
```

A site reaches a public function through a route of its own:

```ts
wireHTTP({
  method: 'post',
  route: '/blog/posts',
  func: ref('blog:listPublishedPosts'),
  auth: false,
})
```

or from an app function with `rpc.invoke('blog:listPublishedPosts', {})`. With
`expose: true` on the wiring, every function except `createComment` is also
callable over `/rpc`; the scoped ones still need the scope.

For a feed a reader can subscribe to, return the document from an app function:

```ts
export const blogFeed = pikkuSessionlessFunc({
  func: async (_services, _data, { rpc }) => {
    const feed = await rpc.invoke('blog:getRssFeed', {})
    return new Response(feed.content, {
      headers: { 'Content-Type': feed.contentType },
    })
  },
})

wireHTTP({ method: 'get', route: '/blog/rss.xml', func: blogFeed, auth: false })
```

Grant the session of whoever writes and moderates the `blog:manage` scope.

### Variables

All are optional until the feed is used.

| Variable | Meaning |
| --- | --- |
| `BLOG_SITE_URL` | The site's http(s) address. Without it `getRssFeed` is refused |
| `BLOG_FEED_TITLE` | Defaults to `Blog` |
| `BLOG_FEED_DESCRIPTION` | Defaults to the title |
| `BLOG_POST_PATH` | The path of a post page, with `{slug}` and optionally `{language}`. Defaults to `/blog/{slug}`. Add `{language}` if two languages use the same slug |

No secrets.

## Rendering safely

- A post `body` is markdown exactly as written, raw HTML included. **The
  frontend must sanitise the HTML it renders from it.** No function turns
  markdown into HTML.
- A comment's `name` and `body` are text typed by a stranger. Escape them. Never
  render them as HTML or markdown.
- `coverImage` is an http(s) URL or a reference without a scheme. Nothing is
  uploaded or fetched.
- The feed holds titles, summaries, author names, tags and links, never bodies
  or comments. All of it is escaped for XML. Titles, descriptions, author names
  and tags are escaped as HTML text first, because a feed reader may render them
  as HTML. A reader that treats a title as plain text shows `&`, `<` and `>` as
  `&amp;`, `&lt;` and `&gt;`.

## Comments and spam

Comments are off for a post until `commentsEnabled` is set. New ones wait for
approval unless the post has `commentsModerated: false`.

`createComment` has **no spam check or rate limit of its own**. It is not
exposed, so call it from an app function that checks a captcha first, and do not
wire it to a route directly. With the `@pikku/addon-altcha` captcha addon (check
that it is published to your registry), wired as `captcha`:

```ts
export const leaveComment = pikkuSessionlessFunc({
  expose: true,
  func: async (_services, { captcha, ...comment }: LeaveComment, { rpc }) => {
    await rpc.invoke('captcha:verifyChallenge', { payload: captcha })
    return await rpc.invoke('blog:createComment', comment)
  },
})
```

Rate-limit that route too: a proof of work makes spam costlier, not impossible.

## Drafts and scheduling

A post is public when it has been published and its `publishedAt` has passed.
That is decided each time it is read, so a scheduled post appears on time with
no job running. Every public function applies the same rule: lists, single
posts, totals, tags and their counts, the feed and comments. A draft or a
future post answers `POST_NOT_FOUND`, the same as one that does not exist.

`createPost` always makes a draft. `publishPost` with a later instant schedules,
with an earlier one back-dates, and with none keeps the date of a public post or
publishes any other now. A cache or CDN in front of the site decides when
visitors see a change.

## Old links

`originalPath` is the path a post had on the previous site, such as
`/post/old-name`. It is unique, and stored decoded, without a trailing slash,
with its query string if it has one. A lookup is normalised the same way and
then matched exactly, so pass the request's path, with only the query
parameters that were part of the old address (drop tracking parameters). An
input that is not a usable path is a 422, so treat that as "not found" in a
catch-all route. Redirect to the new address from there.

## How it behaves

- **Slugs** are lower-case letters and digits of any script, in words joined by
  hyphens, unique per language. Language tags are lower-case (`en`, `pt-br`).
  Database constraints enforce both uniqueness rules, so concurrent writers
  cannot both win.
- **Tags** are stored lower-case, without duplicates, at most 20 on a post.
- **Authors** are your application's user ids: `authorId` is the session's
  `userId` unless given. The addon keeps no user table. The public byline is
  `authorName`, which you set per post. It is never filled from the session, and
  it cannot contain `@`, so an email address is not published by accident. That
  check cannot know what else is private.
- **Input** is checked twice: shapes, patterns, lengths, enums and page sizes by
  the generated JSON Schema, and slugs, paths, references, instants and names by
  the function itself.
- **Errors** from a function start with a code: `INVALID_INPUT` (422),
  `POST_NOT_FOUND` and `COMMENT_NOT_FOUND` (404), `SLUG_TAKEN` and `PATH_TAKEN`
  (409), `COMMENTS_CLOSED` (403). Input the JSON Schema rejects is a 422 with
  the runtime's own message.

## Studio screen

The package ships three screens (`src/screens.ts`), each requiring
`blog:manage`: posts by status with unpublish and delete, a post editor with a
markdown preview and publish and schedule, and the comment queue. Destructive
actions ask first. The preview uses `react-markdown` with GitHub-flavoured
markdown: raw HTML shows as text, images are left out, and only `http`, `https`
and `mailto` addresses become links. If the text
cannot be rendered, the preview says so and the editor keeps the text.

Studio compiles addon screens into its own build, so it is Studio's own backend
that wires the addon with them. Wiring the addon in a site's project does not
add the screens to Studio.

```ts
wireAddon({ name: 'blog', package: '@pikku/addon-blog', expose: true, ui: true })
```

### Which database the screens write to

**The screens edit the blog in Studio's own backend and its database, whatever
project stage or workspace is selected.** They call `blog:*` on that backend,
which needs the addon wired and the `blog_` tables migrated. Posts written there
do not appear on a site that runs its own backend and database.

- **Local Studio.** For a signed-in addon call that comes straight from this
  computer, Studio grants the addon the scopes its functions declare, so the
  screens can read and write with `blog:manage`.
- **Cloud Studio in service mode.** The session holds only Studio's own console
  scope, so every call from these screens is refused for a missing scope.
- **Any other remote access** keeps only the viewer's own scopes, so it needs a
  viewer who holds `blog:manage`.

This is the behaviour of Studio's addon middleware, and a Studio release can
change it.

## Collections

The blog ships two collections, posts (`blogPost`) and comments (`blogComment`). An app wires the addon under `blog` and switches on the ones it wants in its own `db/collections.ts`:

```ts
export const collections = defineCollections<typeof tables>()({
  blogPost: { from: 'blog' },
  blogComment: { from: 'blog', delete: false },
})
```

An entry can switch operations and actions off and add checks of the app's own, and cannot add anything. `pikku all` writes the functions into the app. Each has its own scope (`collections:blogPost:read`, `:create`, `:edit`, `:delete`, `:publish`, `:unpublish`, and `collections:blogComment:read`, `:delete`, `:approve`, `:reject`) and calls the handlers this package exports from `@pikku/addon-blog/collections`, so the rules above apply: publication changes only through the actions, slugs, paths, bylines and tags are checked and normalised, and the Markdown is stored as written. A post's author is the signed-in user. The two comment flags are 0 or 1.

These scopes do not close the other ways in. `blog:manage` still opens every authoring and moderation function of the addon, and the app's own code can write the `blog_` tables directly.

## Tables

The tables are declared in `db/tables.ts` with `defineTables`. `pikku all`
publishes the declaration, and the consumer's `pikku db generate` writes them
into its own migrations: `blog_post`, `blog_post_tag` and `blog_comment`. The
addon never creates a table itself, and uses the application's `kysely` (with
the camel-case plugin). Instants are UTC ISO-8601 text. SQLite gets no `CHECK`
constraints from the declaration; Postgres does.

Both sides need a `@pikku/cli` that publishes and reads addon `db/tables.ts`
declarations. 0.12.213 does not: it publishes an empty declaration. The package
is therefore `private`, and `prepublishOnly` refuses to publish a build with an
empty declaration.

## Data retention

A comment stores the guest's name, email address and text, marked `pii` for the
name and email. The email is returned only by the moderation functions. Nothing
expires: **rejected and pending comments are kept** until `deleteComment` or
`deletePost` removes them. There is no erase-by-email function, so an erasure
request or a retention period is handled by the application, through those
functions or on `blog_comment` itself. Posts keep `authorId` and `authorName`.
No IP address or user agent is stored.

## Not included

Likes, threaded replies, emails and notifications, media upload, importing old
posts, a rich-text editor and the public site's pages. Possible follow-ups:
erasing comments by email, cursor paging, redirects for several old paths per
post, linked translations of a post, full-text search.

## Development

No runtime dependencies beyond the peers. `react`, `@pikku/react`,
`react-markdown` and `remark-gfm` are optional peers, used only by the screens.
`bun run tsc:screens`, which `bun run build` runs, type-checks the screens,
including that every message key exists in `messages/en.json` and no text is
hard-coded. `bun run test` needs Docker: it starts Postgres with
testcontainers.
