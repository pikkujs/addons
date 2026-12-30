# @pikku/addon-onfleet

Onfleet addon.

## Use it

```bash
bun add @pikku/addon-onfleet
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'onfleet', package: '@pikku/addon-onfleet' })
```

## Variables

- `ONFLEET_BASE_URL` — The base URL for the Onfleet API.

## Credentials

Each user connects their own.

- `onfleet` — Onfleet addon.

## Shared credentials

Connected once for the whole app.

- `onfleetWebhookSecret` — The organization's webhook secret, as hex.

## Functions

- `adminCreate` — Create an admin.
- `adminDelete` — Delete an admin.
- `adminGetAll` — Get many admins.
- `adminUpdate` — Update an admin.
- `containerAddTask` — Add tasks to a container.
- `containerGet` — Get a container.
- `containerUpdateTask` — Update tasks on a container.
- `destinationCreate` — Create a destination.
- `destinationGet` — Get a destination.
- `hubCreate` — Create a hub.
- `hubGetAll` — Get many hubs.
- `hubUpdate` — Update a hub.
- `onfleetWebhookReceive` — Read a Onfleet webhook into trigger events.
- `organizationGetDelegatee` — Get a delegatee organization.
- `organizationGet` — Get my organization.
- `recipientCreate` — Create a recipient.
- `recipientGet` — Get a recipient.
- `recipientUpdate` — Update a recipient.
- `taskClone` — Clone a task.
- `taskComplete` — Complete a task.
- `taskCreate` — Create a task.
- `taskDelete` — Delete a task.
- `taskGetAll` — Get many tasks.
- `taskGet` — Get a task.
- `taskUpdate` — Update a task.
- `teamAutoDispatch` — Auto-dispatch a team.
- `teamCreate` — Create a team.
- `teamDelete` — Delete a team.
- `teamGetAll` — Get many teams.
- `teamGetTimeEstimates` — Get time estimates for a team.
- `teamGet` — Get a team.
- `teamUpdate` — Update a team.
- `workerCreate` — Create a worker.
- `workerDelete` — Delete a worker.
- `workerGetAll` — Get many workers.
- `workerGetSchedule` — Get the schedule for a worker.
- `workerGet` — Get a worker.
- `workerUpdate` — Update a worker.
