# @pikku/addon-nextcloud

Access files, folders and users on Nextcloud.

## Use it

```bash
bun add @pikku/addon-nextcloud
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'nextcloud', package: '@pikku/addon-nextcloud' })
```

## Variables

- `NEXTCLOUD_BASE_URL` — The base URL for the Nextcloud API.

## Credentials

Each user connects their own.

- `nextcloud` — Access files, folders and users on Nextcloud.

## Functions

- `fileCopy` — Copy a file.
- `fileDelete` — Delete a file.
- `fileDownload` — Download a file.
- `fileMove` — Move a file.
- `fileShare` — Share a file.
- `fileUpload` — Upload a file.
- `folderCopy` — Copy a folder.
- `folderCreate` — Create a folder.
- `folderDelete` — Delete a folder.
- `folderList` — List the contents of a folder.
- `folderMove` — Move a folder.
- `folderShare` — Share a folder.
- `userCreate` — Create a user.
- `userDelete` — Delete a user.
- `userGetAll` — Get many users.
- `userGet` — Get a user.
- `userUpdate` — Update a user.
