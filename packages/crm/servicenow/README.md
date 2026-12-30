# @pikku/addon-servicenow

Consume the ServiceNow ITSM API.

## Use it

```bash
bun add @pikku/addon-servicenow
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'servicenow', package: '@pikku/addon-servicenow' })
```

## Variables

- `SERVICENOW_BASE_URL` — The base URL for the ServiceNow API.

## Credentials

Each user connects their own.

- `servicenow` — Consume the ServiceNow ITSM API.

## Functions

- `attachmentDelete` — Delete an attachment.
- `attachmentGetAll` — Get all attachments.
- `attachmentGet` — Get an attachment record.
- `attachmentUpload` — Upload an attachment.
- `businessServiceGetAll` — Get all business services.
- `configurationItemGetAll` — Get all configuration items.
- `departmentGetAll` — Get all departments.
- `dictionaryGetAll` — Get all dictionary records.
- `incidentCreate` — Create an incident.
- `incidentDelete` — Delete an incident.
- `incidentGetAll` — Get all incidents.
- `incidentGet` — Get an incident.
- `incidentUpdate` — Update an incident.
- `tableRecordCreate` — Create a table record.
- `tableRecordDelete` — Delete a table record.
- `tableRecordGetAll` — Get all table records.
- `tableRecordGet` — Get a table record.
- `tableRecordUpdate` — Update a table record.
- `userCreate` — Create a user.
- `userDelete` — Delete a user.
- `userGetAll` — Get all users.
- `userGet` — Get a user.
- `userGroupGetAll` — Get all user groups.
- `userRoleGetAll` — Get all user roles.
- `userUpdate` — Update a user.
