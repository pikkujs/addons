# @pikku/addon-clockify

Consume the Clockify time-tracking REST API.

## Use it

```bash
bun add @pikku/addon-clockify
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'clockify', package: '@pikku/addon-clockify' })
```

## Variables

- `CLOCKIFY_BASE_URL` — The base URL for the Clockify API.

## Credentials

Each user connects their own.

- `clockify` — Consume the Clockify time-tracking REST API.

## Shared credentials

Connected once for the whole app.

- `clockifyWebhookSecret` — The webhook's signing token, which Clockify sends in Clockify-Signature.

## Functions

- `clientCreate` — Create a client.
- `clientDelete` — Delete a client.
- `clientGetAll` — Get all clients.
- `clientGet` — Get a client.
- `clientUpdate` — Update a client.
- `clockifyWebhookReceive` — Read a Clockify webhook into trigger events.
- `projectCreate` — Create a project.
- `projectDelete` — Delete a project.
- `projectGetAll` — Get all projects.
- `projectGet` — Get a project.
- `projectUpdate` — Update a project.
- `tagCreate` — Create a tag.
- `tagDelete` — Delete a tag.
- `tagGetAll` — Get all tags.
- `tagUpdate` — Update a tag.
- `taskCreate` — Create a task.
- `taskDelete` — Delete a task.
- `taskGetAll` — Get all tasks.
- `taskGet` — Get a task.
- `taskUpdate` — Update a task.
- `timeEntryCreate` — Create a time entry.
- `timeEntryDelete` — Delete a time entry.
- `timeEntryGet` — Get a time entry.
- `timeEntryUpdate` — Update a time entry.
- `userGetAll` — Get all users.
- `workspaceGetAll` — Get all workspaces.
