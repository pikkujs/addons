# @pikku/addon-twitter

Post, like, search tweets, send DMs, manage lists and users via the X API.

## Use it

```bash
bun add @pikku/addon-twitter
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'twitter', package: '@pikku/addon-twitter' })
```

## Secrets

- `TWITTER_OAUTH_APP` — OAuth2 app client id and secret for X (Twitter).

## Variables

- `TWITTER_BASE_URL` — The base URL for the X (Twitter) API.

## Credentials

Each user connects their own.

- `twitter` — Post, like, search tweets, send DMs, manage lists and users via the X API.

## Functions

- `directMessageCreate` — Send a direct message.
- `listAdd` — Add a member to a list.
- `tweetCreate` — Create a tweet.
- `tweetDelete` — Delete a tweet.
- `tweetLike` — Like a tweet.
- `tweetRetweet` — Retweet a tweet.
- `tweetSearch` — Search recent tweets.
- `userSearch` — Search a user by username.
