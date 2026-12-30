# @pikku/addon-cortex

Run Cortex analyzers and responders on observables and entities.

## Use it

```bash
bun add @pikku/addon-cortex
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'cortex', package: '@pikku/addon-cortex' })
```

## Variables

- `CORTEX_BASE_URL` — The base URL for the Cortex API.

## Credentials

Each user connects their own.

- `cortex` — Run Cortex analyzers and responders on observables and entities.

## Functions

- `analyzerExecute` — Run an analyzer on an observable.
- `jobGet` — Get details of a job.
- `jobReport` — Get details and report of a job.
- `responderExecute` — Run a responder on an entity.
