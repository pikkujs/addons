# @pikku/addon-pushbullet

Pushbullet addon.

## Use it

```bash
bun add @pikku/addon-pushbullet
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'pushbullet', package: '@pikku/addon-pushbullet' })
```

## Variables

- `PUSHBULLET_BASE_URL` — The base URL for the Pushbullet API.

## Credentials

Each user connects their own.

- `pushbullet` — Pushbullet addon.

## Functions

- `pushCreate` — Push create.
- `pushDelete` — Push delete.
- `pushGetAll` — Push get all.
- `pushUpdate` — Push update.
