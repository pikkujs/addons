# @pikku/addon-raindrop

Consume the Raindrop bookmarks API.

## Use it

```bash
bun add @pikku/addon-raindrop
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'raindrop', package: '@pikku/addon-raindrop' })
```

## Secrets

- `RAINDROP_OAUTH_APP` — OAuth2 app client id and secret for Raindrop.

## Variables

- `RAINDROP_BASE_URL` — The base URL for the Raindrop API.

## Credentials

Each user connects their own.

- `raindrop` — Consume the Raindrop bookmarks API.

## Functions

- `bookmarkCreate` — Create a bookmark.
- `bookmarkDelete` — Delete a bookmark.
- `bookmarkGetAll` — Get all bookmarks in a collection.
- `bookmarkGet` — Get a bookmark.
- `bookmarkUpdate` — Update a bookmark.
- `collectionCreate` — Create a collection.
- `collectionDelete` — Delete a collection.
- `collectionGetAll` — Get all root collections.
- `collectionGet` — Get a collection.
- `collectionUpdate` — Update a collection.
- `tagDelete` — Delete tags.
- `tagGetAll` — Get all tags.
- `userGet` — Get the authenticated user.
