# @pikku/addon-linear

Consume the Linear issue tracking GraphQL API.

## Use it

```bash
bun add @pikku/addon-linear
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'linear', package: '@pikku/addon-linear' })
```

## Variables

- `LINEAR_BASE_URL` — The base URL for the Linear API.

## Credentials

Each user connects their own.

- `linear` — Consume the Linear issue tracking GraphQL API.

## Shared credentials

Connected once for the whole app.

- `linearWebhookSecret` — The Linear webhook's signing secret.

## Functions

- `commentAddComment` — Add a comment to an issue.
- `issueAddLink` — Add a link to an issue.
- `issueCreate` — Create an issue.
- `issueDelete` — Delete an issue.
- `issueGetAll` — Get many issues.
- `issueGet` — Get an issue.
- `issueUpdate` — Update an issue.
- `linearWebhookReceive` — Read a Linear webhook into trigger events.
