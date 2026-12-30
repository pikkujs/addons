# @pikku/addon-microsoft-one-drive

Consume the Microsoft OneDrive API.

## Use it

```bash
bun add @pikku/addon-microsoft-one-drive
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'microsoft-one-drive', package: '@pikku/addon-microsoft-one-drive' })
```

## Secrets

- `MICROSOFT_ONE_DRIVE_OAUTH_APP` — OAuth2 app client id and secret for Microsoft OneDrive.

## Variables

- `MICROSOFT_ONE_DRIVE_BASE_URL` — The base URL for the Microsoft OneDrive API.

## Credentials

Each user connects their own.

- `microsoftOneDrive` — Consume the Microsoft OneDrive API.

## Shared credentials

Connected once for the whole app.

- `microsoftOneDriveWebhookSecret` — The clientState given when the Graph subscription was created.

## Functions

- `fileCopy` — Copy a file.
- `fileDelete` — Delete a file.
- `fileDownload` — Download a file.
- `fileGet` — Get a file.
- `fileMove` — Move a file.
- `fileRename` — Rename a file.
- `fileSearch` — Search files.
- `fileShare` — Create a sharing link for a file.
- `fileUpload` — Upload a file.
- `folderCreate` — Create a folder.
- `folderDelete` — Delete a folder.
- `folderGetChildren` — Get folder children.
- `folderMove` — Move a folder.
- `folderRename` — Rename a folder.
- `folderSearch` — Search folders.
- `folderShare` — Create a sharing link for a folder.
- `microsoftOneDriveWebhookReceive` — Read a Microsoft OneDrive webhook into trigger events.
