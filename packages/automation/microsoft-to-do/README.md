# @pikku/addon-microsoft-to-do

Consume the Microsoft To Do API (tasks, lists, linked resources).

## Use it

```bash
bun add @pikku/addon-microsoft-to-do
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'microsoft-to-do', package: '@pikku/addon-microsoft-to-do' })
```

## Secrets

- `MICROSOFT_TO_DO_OAUTH_APP` — OAuth2 app client id and secret for Microsoft To Do.

## Variables

- `MICROSOFT_TO_DO_BASE_URL` — The base URL for the Microsoft To Do API.

## Credentials

Each user connects their own.

- `microsoftToDo` — Consume the Microsoft To Do API (tasks, lists, linked resources).

## Functions

- `linkedResourceCreate` — Create a linked resource.
- `linkedResourceDelete` — Delete a linked resource.
- `linkedResourceGetAll` — List linked resources.
- `linkedResourceGet` — Get a linked resource.
- `linkedResourceUpdate` — Update a linked resource.
- `listCreate` — Create a task list.
- `listDelete` — Delete a task list.
- `listGetAll` — List task lists.
- `listGet` — Get a task list.
- `listUpdate` — Update a task list.
- `taskCreate` — Create a task.
- `taskDelete` — Delete a task.
- `taskGetAll` — List tasks.
- `taskGet` — Get a task.
- `taskUpdate` — Update a task.
