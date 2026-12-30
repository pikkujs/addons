# @pikku/addon-filemaker

Retrieve and manage data via the FileMaker Data API.

## Use it

```bash
bun add @pikku/addon-filemaker
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'filemaker', package: '@pikku/addon-filemaker' })
```

## Variables

- `FILEMAKER_BASE_URL` — The base URL for the FileMaker API.

## Credentials

Each user connects their own.

- `filemaker` — Retrieve and manage data via the FileMaker Data API.

## Functions

- `recordCreate` — Create a record.
- `recordDelete` — Delete a record.
- `recordDuplicate` — Duplicate a record.
- `recordEdit` — Edit a record.
- `recordFind` — Find records.
- `recordGet` — Get a record by ID.
- `recordList` — Get records from a layout.
- `recordPerformScript` — Perform a script.
