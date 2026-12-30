# @pikku/addon-linkedin

Consume LinkedIn API.

## Use it

```bash
bun add @pikku/addon-linkedin
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'linkedin', package: '@pikku/addon-linkedin' })
```

## Secrets

- `LINKEDIN_OAUTH_APP` — OAuth2 app client id and secret for LinkedIn.

## Variables

- `LINKEDIN_BASE_URL` — The base URL for the LinkedIn API.

## Credentials

Each user connects their own.

- `linkedin` — Consume LinkedIn API.

## Functions

- `postCreate` — Create a new post.
