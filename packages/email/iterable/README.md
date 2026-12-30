# @pikku/addon-iterable

Consume the Iterable marketing API.

## Use it

```bash
bun add @pikku/addon-iterable
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'iterable', package: '@pikku/addon-iterable' })
```

## Variables

- `ITERABLE_BASE_URL` — The base URL for the Iterable API.

## Credentials

Each user connects their own.

- `iterable` — Consume the Iterable marketing API.

## Functions

- `eventTrack` — Track events in bulk.
- `userDelete` — Delete a user by email.
- `userGet` — Get a user by email.
- `userListAdd` — Add subscribers to a list.
- `userListRemove` — Remove subscribers from a list.
- `userUpsert` — Create or update a user.
