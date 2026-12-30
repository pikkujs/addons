# @pikku/addon-matrix

Consume the Matrix chat API.

## Use it

```bash
bun add @pikku/addon-matrix
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'matrix', package: '@pikku/addon-matrix' })
```

## Variables

- `MATRIX_BASE_URL` — The base URL for the Matrix API.

## Credentials

Each user connects their own.

- `matrix` — Consume the Matrix chat API.

## Functions

- `accountWhoami` — Get the current user account.
- `eventGet` — Get a single event.
- `mediaUpload` — Upload media.
- `messageGetAll` — Get messages from a room.
- `messageSend` — Send a message to a room.
- `roomCreate` — Create a room.
- `roomInvite` — Invite a user to a room.
- `roomJoin` — Join a room.
- `roomKick` — Kick a user from a room.
- `roomLeave` — Leave a room.
- `roomMemberGetAll` — Get members of a room.
