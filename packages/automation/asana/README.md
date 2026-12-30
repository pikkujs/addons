# @pikku/addon-asana

Consume the Asana REST API.

## Use it

```bash
bun add @pikku/addon-asana
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'asana', package: '@pikku/addon-asana' })
```

## Variables

- `ASANA_BASE_URL` — The base URL for the Asana API.

## Credentials

Each user connects their own.

- `asana` — Consume the Asana REST API.

## Shared credentials

Connected once for the whole app.

- `asanaWebhookSecret` — The X-Hook-Secret Asana sent in the handshake when the webhook was created.

## Functions

- `asanaWebhookCreate` — Create an Asana webhook pointed at this app.
- `asanaWebhookReceive` — Read an Asana webhook into trigger events.
- `projectCreate` — Project create.
- `projectDelete` — Project delete.
- `projectGetAll` — Project get all.
- `projectGet` — Project get.
- `projectUpdate` — Project update.
- `subtaskCreate` — Subtask create.
- `subtaskGetAll` — Subtask get all.
- `taskCommentAdd` — Task comment add.
- `taskCommentRemove` — Task comment remove.
- `taskCreate` — Task create.
- `taskDelete` — Task delete.
- `taskGetAll` — Task get all.
- `taskGet` — Task get.
- `taskMove` — Task move.
- `taskProjectAdd` — Task project add.
- `taskProjectRemove` — Task project remove.
- `taskSearch` — Task search.
- `taskTagAdd` — Task tag add.
- `taskTagRemove` — Task tag remove.
- `taskUpdate` — Task update.
- `userGetAll` — User get all.
- `userGet` — User get.
