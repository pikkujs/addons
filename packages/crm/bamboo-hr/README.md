# @pikku/addon-bamboo-hr

Consume the BambooHR HR API.

## Use it

```bash
bun add @pikku/addon-bamboo-hr
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'bamboo-hr', package: '@pikku/addon-bamboo-hr' })
```

## Variables

- `BAMBOO_HR_BASE_URL` — The base URL for the BambooHR API.

## Credentials

Each user connects their own.

- `bambooHr` — Consume the BambooHR HR API.

## Functions

- `companyReportGet` — Get a company report.
- `employeeCreate` — Create an employee.
- `employeeDocumentDelete` — Delete an employee document.
- `employeeDocumentDownload` — Download an employee document.
- `employeeDocumentGetAll` — Get many employee documents.
- `employeeDocumentUpdate` — Update an employee document.
- `employeeDocumentUpload` — Upload an employee document.
- `employeeGetAll` — Get many employees.
- `employeeGet` — Get an employee.
- `employeeUpdate` — Update an employee.
- `fileDelete` — Delete a company file.
- `fileDownload` — Download a company file.
- `fileGetAll` — Get many company files.
- `fileUpdate` — Update a company file.
- `fileUpload` — Upload a company file.
