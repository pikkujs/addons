# @pikku/addon-google-tasks

Consume the Google Tasks API.

## Use it

```bash
bun add @pikku/addon-google-tasks
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-tasks', package: '@pikku/addon-google-tasks' })
```

## Secrets

- `GOOGLE_TASKS_OAUTH_APP` — OAuth2 app client id and secret for Google Tasks. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_TASKS_BASE_URL` — The base URL for the Google Tasks API.

## Credentials

Each user connects their own.

- `googleTasks` — Connects a Google account so this app can use Google Tasks. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `taskCreate` — Create a task in a task list.
- `taskDelete` — Delete a task.
- `taskGetAll` — List all tasks in a task list.
- `taskGet` — Get a task by ID.
- `taskUpdate` — Update a task.
