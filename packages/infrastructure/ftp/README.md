# @pikku/addon-ftp

Transfer files via FTP or SFTP.

## Use it

```bash
bun add @pikku/addon-ftp
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'ftp', package: '@pikku/addon-ftp' })
```

## Variables

- `FTP_BASE_URL` — The base URL for the FTP API.

## Credentials

Each user connects their own.

- `ftp` — Transfer files via FTP or SFTP.

## Functions

- `fileDelete` — Delete a file or folder.
- `fileDownload` — Download a file.
- `fileList` — List folder content.
- `fileRename` — Rename or move a file or folder.
- `fileUpload` — Upload a file.
