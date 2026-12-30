# @pikku/addon-taiga

Consume the Taiga API.

## Use it

```bash
bun add @pikku/addon-taiga
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'taiga', package: '@pikku/addon-taiga' })
```

## Variables

- `TAIGA_BASE_URL` — The base URL for the Taiga API.

## Credentials

Each user connects their own.

- `taiga` — Consume the Taiga API.

## Shared credentials

Connected once for the whole app.

- `taigaWebhookSecret` — The webhook's secret key.

## Functions

- `epicCreate` — EpicCreate.
- `epicDelete` — EpicDelete.
- `epicGetAll` — EpicGetAll.
- `epicGet` — EpicGet.
- `epicUpdate` — EpicUpdate.
- `issueCreate` — IssueCreate.
- `issueDelete` — IssueDelete.
- `issueGetAll` — IssueGetAll.
- `issueGet` — IssueGet.
- `issueUpdate` — IssueUpdate.
- `taigaWebhookReceive` — Read a Taiga webhook into trigger events.
- `taskCreate` — TaskCreate.
- `taskDelete` — TaskDelete.
- `taskGetAll` — TaskGetAll.
- `taskGet` — TaskGet.
- `taskUpdate` — TaskUpdate.
- `userStoryCreate` — UserStoryCreate.
- `userStoryDelete` — UserStoryDelete.
- `userStoryGetAll` — UserStoryGetAll.
- `userStoryGet` — UserStoryGet.
- `userStoryUpdate` — UserStoryUpdate.
