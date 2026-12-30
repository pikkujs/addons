# @pikku/addon-reddit

Consume the Reddit API.

## Use it

```bash
bun add @pikku/addon-reddit
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'reddit', package: '@pikku/addon-reddit' })
```

## Secrets

- `REDDIT_OAUTH_APP` — OAuth2 app client id and secret for Reddit.

## Variables

- `REDDIT_BASE_URL` — The base URL for the Reddit API.

## Credentials

Each user connects their own.

- `reddit` — Consume the Reddit API.

## Functions

- `postCommentCreate` — Create a comment on a post.
- `postCommentDelete` — Delete a comment.
- `postCommentGetAll` — Get all comments on a post.
- `postCommentReply` — Reply to a comment.
- `postCreate` — Create a post.
- `postDelete` — Delete a post.
- `postGetAll` — Get all posts in a subreddit.
- `postGet` — Get a post.
- `postSearch` — Search posts.
- `profileGet` — Get the authenticated user's profile.
- `subredditGetAll` — Get all subreddits.
- `subredditGet` — Get information about a subreddit.
- `userGet` — Get information about a user.
