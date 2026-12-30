# @pikku/addon-the-hive

Consume TheHive security incident response API.

## Use it

```bash
bun add @pikku/addon-the-hive
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'the-hive', package: '@pikku/addon-the-hive' })
```

## Variables

- `THE_HIVE_BASE_URL` — The base URL for the TheHive API.

## Credentials

Each user connects their own.

- `theHive` — Consume TheHive security incident response API.

## Functions

- `alertCount` — Count alerts.
- `alertCreate` — Create an alert.
- `alertExecuteResponder` — Execute a responder on an alert.
- `alertGetAll` — Get many alerts.
- `alertGet` — Get an alert.
- `alertMarkAsRead` — Mark an alert as read.
- `alertMarkAsUnread` — Mark an alert as unread.
- `alertMerge` — Merge an alert into an existing case.
- `alertPromote` — Promote an alert into a case.
- `alertUpdate` — Update an alert.
- `caseCount` — Count cases.
- `caseCreate` — Create a case.
- `caseExecuteResponder` — Execute a responder on a case.
- `caseGetAll` — Get many cases.
- `caseGet` — Get a case.
- `caseUpdate` — Update a case.
- `logCreate` — Create a log.
- `logExecuteResponder` — Execute a responder on a log.
- `logGetAll` — Get many logs.
- `logGet` — Get a log.
- `observableCount` — Count observables.
- `observableCreate` — Create an observable.
- `observableExecuteAnalyzer` — Execute an analyzer on an observable.
- `observableExecuteResponder` — Execute a responder on an observable.
- `observableGetAll` — Get many observables.
- `observableGet` — Get an observable.
- `observableSearch` — Search observables.
- `observableUpdate` — Update an observable.
- `taskCount` — Count tasks.
- `taskCreate` — Create a task.
- `taskExecuteResponder` — Execute a responder on a task.
- `taskGetAll` — Get many tasks.
- `taskGet` — Get a task.
- `taskSearch` — Search tasks.
- `taskUpdate` — Update a task.
