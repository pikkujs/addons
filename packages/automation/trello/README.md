# @pikku/addon-trello

Create, change and delete Trello boards, cards, lists and more.

## Use it

```bash
bun add @pikku/addon-trello
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'trello', package: '@pikku/addon-trello' })
```

## Variables

- `TRELLO_BASE_URL` — The base URL for the Trello API.

## Credentials

Each user connects their own.

- `trello` — Create, change and delete Trello boards, cards, lists and more.

## Shared credentials

Connected once for the whole app.

- `trelloWebhookSecret` — The app's OAuth secret, which Trello signs webhooks with.

## Functions

<details>
<summary>All 42 functions</summary>

- `attachmentCreate` — Create an attachment.
- `attachmentDelete` — Delete an attachment.
- `attachmentGetAll` — Get many attachments.
- `attachmentGet` — Get an attachment.
- `boardCreate` — Create a board.
- `boardDelete` — Delete a board.
- `boardGet` — Get a board.
- `boardMemberAdd` — Add a board member.
- `boardMemberGetAll` — Get many board members.
- `boardMemberInvite` — Invite a board member.
- `boardMemberRemove` — Remove a board member.
- `boardUpdate` — Update a board.
- `cardCommentCreate` — Create a card comment.
- `cardCommentDelete` — Delete a card comment.
- `cardCommentUpdate` — Update a card comment.
- `cardCreate` — Create a card.
- `cardDelete` — Delete a card.
- `cardGet` — Get a card.
- `cardUpdate` — Update a card.
- `checklistCompletedCheckItems` — Get completed checklist items.
- `checklistCreateCheckItem` — Create checklist item.
- `checklistCreate` — Create a checklist.
- `checklistDeleteCheckItem` — Delete a checklist item.
- `checklistDelete` — Delete a checklist.
- `checklistGetAll` — Get many checklists.
- `checklistGetCheckItem` — Get checklist items.
- `checklistGet` — Get a checklist.
- `checklistUpdateCheckItem` — Update a checklist item.
- `labelAddLabel` — Add a label to a card.
- `labelCreate` — Create a label.
- `labelDelete` — Delete a label.
- `labelGetAll` — Get many labels.
- `labelGet` — Get a label.
- `labelRemoveLabel` — Remove a label from a card.
- `labelUpdate` — Update a label.
- `listArchive` — Archive or unarchive a list.
- `listCreate` — Create a list.
- `listGetAll` — Get many lists.
- `listGetCards` — Get all cards in a list.
- `listGet` — Get a list.
- `listUpdate` — Update a list.
- `trelloWebhookReceive` — Read a Trello webhook into trigger events.

</details>
