# @pikku/addon-ghost

Consume the Ghost blogging CMS Admin and Content API.

## Use it

```bash
bun add @pikku/addon-ghost
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'ghost', package: '@pikku/addon-ghost' })
```

## Variables

- `GHOST_BASE_URL` — The base URL for the Ghost API.

## Credentials

Each user connects their own.

- `ghost` — Consume the Ghost blogging CMS Admin and Content API.

## Shared credentials

Connected once for the whole app.

- `ghostWebhookSecret` — The webhook's secret.

## Functions

- `ghostWebhookReceive` — Read a Ghost webhook into trigger events.
- `postCreate` — Create a post.
- `postDelete` — Delete a post.
- `postGetAll` — Get many posts.
- `postGet` — Get a post.
- `postUpdate` — Update a post.
