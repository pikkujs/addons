# @pikku/addon-wekan

Consume the Wekan kanban API.

## Use it

```bash
bun add @pikku/addon-wekan
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'wekan', package: '@pikku/addon-wekan' })
```

## Variables

- `WEKAN_BASE_URL` — The base URL for the Wekan API.

## Credentials

Each user connects their own.

- `wekan` — Consume the Wekan kanban API.

## Shared credentials

Connected once for the whole app.

- `wekanWebhookSecret` — A token of your choosing, added to the outgoing webhook URL as ?token=.

## Functions

- `boardCreate` — Create a board.
- `boardDelete` — Delete a board.
- `boardGetAll` — Get all boards for a user.
- `boardGet` — Get a board.
- `cardCommentCreate` — Create a comment on a card.
- `cardCommentDelete` — Delete a comment.
- `cardCommentGetAll` — Get all comments on a card.
- `cardCommentGet` — Get a comment.
- `cardCreate` — Create a card.
- `cardDelete` — Delete a card.
- `cardGetAll` — Get all cards in a list.
- `cardGet` — Get a card.
- `cardUpdate` — Update a card.
- `checklistCreate` — Create a checklist.
- `checklistDelete` — Delete a checklist.
- `checklistGetAll` — Get all checklists on a card.
- `checklistGet` — Get a checklist.
- `checklistItemDelete` — Delete a checklist item.
- `checklistItemGet` — Get a checklist item.
- `checklistItemUpdate` — Update a checklist item.
- `listCreate` — Create a list.
- `listDelete` — Delete a list.
- `listGetAll` — Get all lists on a board.
- `listGet` — Get a list.
- `wekanWebhookReceive` — Read a Wekan webhook into trigger events.
