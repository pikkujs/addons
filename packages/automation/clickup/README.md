# @pikku/addon-clickup

Consume the ClickUp API.

## Use it

```bash
bun add @pikku/addon-clickup
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'clickup', package: '@pikku/addon-clickup' })
```

## Variables

- `CLICKUP_BASE_URL` — The base URL for the ClickUp API.

## Credentials

Each user connects their own.

- `clickup` — Consume the ClickUp API.

## Shared credentials

Connected once for the whole app.

- `clickupWebhookSecret` — The secret ClickUp returned when the webhook was created.

## Functions

<details>
<summary>All 45 functions</summary>

- `checklistCreate` — Checklist create.
- `checklistDelete` — Checklist delete.
- `checklistUpdate` — Checklist update.
- `clickupWebhookReceive` — Read a ClickUp webhook into trigger events.
- `commentCreate` — Comment create.
- `commentDelete` — Comment delete.
- `commentGetAll` — Comment get all.
- `commentUpdate` — Comment update.
- `folderCreate` — Folder create.
- `folderDelete` — Folder delete.
- `folderGetAll` — Folder get all.
- `folderGet` — Folder get.
- `folderUpdate` — Folder update.
- `goalCreate` — Goal create.
- `goalDelete` — Goal delete.
- `goalGetAll` — Goal get all.
- `goalGet` — Goal get.
- `goalUpdate` — Goal update.
- `listCreate` — List create.
- `listCustomFields` — List custom fields.
- `listDelete` — List delete.
- `listGetAll` — List get all.
- `listGet` — List get.
- `listMember` — List member.
- `listUpdate` — List update.
- `spaceTagCreate` — Space tag create.
- `spaceTagDelete` — Space tag delete.
- `spaceTagGetAll` — Space tag get all.
- `spaceTagUpdate` — Space tag update.
- `taskCreate` — Task create.
- `taskDelete` — Task delete.
- `taskGetAll` — Task get all.
- `taskGet` — Task get.
- `taskMember` — Task member.
- `taskSetCustomField` — Task set custom field.
- `taskTagAdd` — Task tag add.
- `taskTagRemove` — Task tag remove.
- `taskUpdate` — Task update.
- `timeEntryCreate` — Time entry create.
- `timeEntryDelete` — Time entry delete.
- `timeEntryGetAll` — Time entry get all.
- `timeEntryGet` — Time entry get.
- `timeEntryStart` — Time entry start.
- `timeEntryStop` — Time entry stop.
- `timeEntryUpdate` — Time entry update.

</details>
