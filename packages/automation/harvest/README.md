# @pikku/addon-harvest

Harvest addon.

## Use it

```bash
bun add @pikku/addon-harvest
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'harvest', package: '@pikku/addon-harvest' })
```

## Secrets

- `HARVEST_OAUTH_APP` — OAuth2 app client id and secret for Harvest.

## Variables

- `HARVEST_BASE_URL` — The base URL for the Harvest API.

## Credentials

Each user connects their own.

- `harvest` — Harvest addon.

## Functions

<details>
<summary>All 51 functions</summary>

- `clientCreate` — Create client.
- `clientDelete` — Client delete.
- `clientGetAll` — List clients.
- `clientGet` — Client get.
- `clientUpdate` — Client update.
- `companyGet` — Get company.
- `contactCreate` — Contact create.
- `contactDelete` — Contact delete.
- `contactGetAll` — Contact get all.
- `contactGet` — Contact get.
- `contactUpdate` — Contact update.
- `estimateCreate` — Estimate create.
- `estimateDelete` — Estimate delete.
- `estimateGetAll` — Estimate get all.
- `estimateGet` — Estimate get.
- `estimateUpdate` — Estimate update.
- `expenseCreate` — Expense create.
- `expenseDelete` — Expense delete.
- `expenseGetAll` — Expense get all.
- `expenseGet` — Expense get.
- `expenseUpdate` — Expense update.
- `invoiceCreate` — Invoice create.
- `invoiceDelete` — Invoice delete.
- `invoiceGetAll` — Invoice get all.
- `invoiceGet` — Invoice get.
- `invoiceUpdate` — Invoice update.
- `projectCreate` — Project create.
- `projectDelete` — Project delete.
- `projectGetAll` — Project get all.
- `projectGet` — Project get.
- `projectUpdate` — Project update.
- `taskCreate` — Task create.
- `taskDelete` — Task delete.
- `taskGetAll` — Task get all.
- `taskGet` — Task get.
- `taskUpdate` — Task update.
- `timeEntryCreateByDuration` — Time entry create by duration.
- `timeEntryCreateByStartEnd` — Time entry create by start end.
- `timeEntryDeleteExternal` — Time entry delete external.
- `timeEntryDelete` — Time entry delete.
- `timeEntryGetAll` — Time entry get all.
- `timeEntryGet` — Time entry get.
- `timeEntryRestartTime` — Time entry restart time.
- `timeEntryStopTime` — Time entry stop time.
- `timeEntryUpdate` — Time entry update.
- `userCreate` — User create.
- `userDelete` — User delete.
- `userGetAll` — User get all.
- `userGet` — User get.
- `userMe` — User me.
- `userUpdate` — User update.

</details>
