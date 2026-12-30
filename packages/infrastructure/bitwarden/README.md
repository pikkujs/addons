# @pikku/addon-bitwarden

Consume the Bitwarden organization management API.

## Use it

```bash
bun add @pikku/addon-bitwarden
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'bitwarden', package: '@pikku/addon-bitwarden' })
```

## Variables

- `BITWARDEN_BASE_URL` — The base URL for the Bitwarden API.

## Credentials

Each user connects their own.

- `bitwarden` — Consume the Bitwarden organization management API.

## Functions

- `collectionDelete` — Delete a collection.
- `collectionGetAll` — List collections.
- `collectionGet` — Get a collection.
- `collectionUpdate` — Update a collection.
- `eventGetAll` — List events.
- `groupCreate` — Create a group.
- `groupDelete` — Delete a group.
- `groupGetAll` — List groups.
- `groupGetMembers` — Get group member ids.
- `groupGet` — Get a group.
- `groupUpdateMembers` — Update group member ids.
- `groupUpdate` — Update a group.
- `memberCreate` — Create a member.
- `memberDelete` — Delete a member.
- `memberGetAll` — List members.
- `memberGetGroups` — Get member group ids.
- `memberGet` — Get a member.
- `memberUpdateGroups` — Update member group ids.
- `memberUpdate` — Update a member.
