# @pikku/addon-orbit

Consume the Orbit API.

## Use it

```bash
bun add @pikku/addon-orbit
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'orbit', package: '@pikku/addon-orbit' })
```

## Variables

- `ORBIT_BASE_URL` — The base URL for the Orbit API.

## Credentials

Each user connects their own.

- `orbit` — Consume the Orbit API.

## Functions

- `activityCreate` — Create an activity for a member.
- `activityGetAll` — Get many activities.
- `memberDelete` — Delete a member.
- `memberGetAll` — Get many members in a workspace.
- `memberGet` — Get a member.
- `memberLookup` — Lookup a member by identity.
- `memberUpdate` — Update a member.
- `memberUpsert` — Create or update a member.
- `noteCreate` — Create a note.
- `noteGetAll` — Get many notes for a member.
- `noteUpdate` — Update a note.
- `postCreate` — Create a post.
- `postDelete` — Delete a post.
- `postGetAll` — Get many posts.
