# @pikku/addon-vero

Vero addon.

## Use it

```bash
bun add @pikku/addon-vero
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'vero', package: '@pikku/addon-vero' })
```

## Variables

- `VERO_BASE_URL` — The base URL for the Vero API.

## Credentials

Each user connects their own.

- `vero` — Vero addon.

## Functions

- `eventTrack` — Event track.
- `userAddTags` — User add tags.
- `userAlias` — User alias.
- `userCreate` — User create.
- `userDelete` — User delete.
- `userResubscribe` — User resubscribe.
- `userUnsubscribe` — User unsubscribe.
