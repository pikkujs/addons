# @pikku/addon-microsoft-excel

Consume the Microsoft Excel API for workbooks stored in OneDrive.

## Use it

```bash
bun add @pikku/addon-microsoft-excel
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'microsoft-excel', package: '@pikku/addon-microsoft-excel' })
```

## Secrets

- `MICROSOFT_EXCEL_OAUTH_APP` — OAuth2 app client id and secret for Microsoft Excel (OneDrive).

## Variables

- `MICROSOFT_EXCEL_BASE_URL` — The base URL for the Microsoft Excel (OneDrive) API.

## Credentials

Each user connects their own.

- `microsoftExcel` — Consume the Microsoft Excel API for workbooks stored in OneDrive.

## Functions

- `tableAppend` — Append rows to table.
- `tableConvertToRange` — Convert to range.
- `tableCreate` — Create a table.
- `tableDelete` — Delete a table.
- `tableGetColumns` — Get columns.
- `tableGetRows` — Get rows.
- `tableLookup` — Lookup a column.
- `workbookAddWorksheet` — Add a sheet to a workbook.
- `workbookDelete` — Delete workbook.
- `workbookGetAll` — Get workbooks.
- `worksheetAppend` — Append data to sheet.
- `worksheetClear` — Clear sheet.
- `worksheetDelete` — Delete sheet.
- `worksheetGetAll` — Get sheets.
- `worksheetReadRows` — Get rows from sheet.
- `worksheetUpdate` — Update sheet.
- `worksheetUpsert` — Append or update a sheet.
