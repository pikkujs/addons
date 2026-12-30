# @pikku/addon-monday-com

Consume the Monday.com GraphQL API.

## Use it

```bash
bun add @pikku/addon-monday-com
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'monday-com', package: '@pikku/addon-monday-com' })
```

## Variables

- `MONDAY_COM_BASE_URL` — The base URL for the Monday.com API.

## Credentials

Each user connects their own.

- `mondayCom` — Consume the Monday.com GraphQL API.

## Shared credentials

Connected once for the whole app.

- `mondayComWebhookSecret` — A token of your choosing, added to the webhook URL as ?token=.

## Functions

- `boardArchive` — Archive a board.
- `boardColumnCreate` — Create a board column.
- `boardColumnGetAll` — Get many board columns.
- `boardCreate` — Create a board.
- `boardGetAll` — Get many boards.
- `boardGet` — Get a board.
- `boardGroupCreate` — Create a board group.
- `boardGroupDelete` — Delete a board group.
- `boardGroupGetAll` — Get many board groups.
- `boardItemAddUpdate` — Add an update to an item.
- `boardItemChangeColumnValue` — Change a column value of an item.
- `boardItemChangeMultipleColumnValues` — Change multiple column values of an item.
- `boardItemCreate` — Create an item.
- `boardItemDelete` — Delete an item.
- `boardItemGetAll` — Get many items.
- `boardItemGetByColumnValue` — Get items by column value.
- `boardItemGet` — Get an item.
- `boardItemMove` — Move an item to a group.
- `mondayComWebhookReceive` — Read a monday.com webhook into trigger events.
