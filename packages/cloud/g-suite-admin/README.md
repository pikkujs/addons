# @pikku/addon-g-suite-admin

Manage Google Workspace users and groups via the Admin SDK Directory API.

## Use it

```bash
bun add @pikku/addon-g-suite-admin
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'g-suite-admin', package: '@pikku/addon-g-suite-admin' })
```

## Secrets

- `G_SUITE_ADMIN_OAUTH_APP` — OAuth2 app client id and secret for Google Workspace Admin. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `G_SUITE_ADMIN_BASE_URL` — The base URL for the Google Workspace Admin API.

## Credentials

Each user connects their own.

- `gSuiteAdmin` — Connects a Google account so this app can use Google Workspace Admin. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `groupCreate` — Create a group.
- `groupDelete` — Delete a group.
- `groupGetAll` — List groups.
- `groupGet` — Get a group.
- `groupUpdate` — Update a group.
- `userAddToGroup` — Add a user to a group.
- `userCreate` — Create a user.
- `userDelete` — Delete a user.
- `userGetAll` — List users.
- `userGet` — Get a user.
- `userRemoveFromGroup` — Remove a user from a group.
- `userUpdate` — Update a user.
