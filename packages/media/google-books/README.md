# @pikku/addon-google-books

Google Books addon.

## Use it

```bash
bun add @pikku/addon-google-books
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-books', package: '@pikku/addon-google-books' })
```

## Secrets

- `GOOGLE_BOOKS_OAUTH_APP` — OAuth2 app client id and secret for Google Books. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_BOOKS_BASE_URL` — The base URL for the Google Books API.

## Credentials

Each user connects their own.

- `googleBooks` — Connects a Google account so this app can use Google Books. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `bookshelfGetAll` — Get many public bookshelves for a user.
- `bookshelfGet` — Get a bookshelf resource for a user.
- `bookshelfVolumeAdd` — Add a volume to a bookshelf.
- `bookshelfVolumeClear` — Clear all volumes from a bookshelf.
- `bookshelfVolumeGetAll` — Get many volumes in a bookshelf for a user.
- `bookshelfVolumeMove` — Move a volume within a bookshelf.
- `bookshelfVolumeRemove` — Remove a volume from a bookshelf.
- `volumeGetAll` — Get many volumes filtered by query.
- `volumeGet` — Get a volume resource based on ID.
