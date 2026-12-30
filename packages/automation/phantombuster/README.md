# @pikku/addon-phantombuster

Consume the Phantombuster API to launch and manage agents.

## Use it

```bash
bun add @pikku/addon-phantombuster
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'phantombuster', package: '@pikku/addon-phantombuster' })
```

## Variables

- `PHANTOMBUSTER_BASE_URL` — The base URL for the Phantombuster API.

## Credentials

Each user connects their own.

- `phantombuster` — Consume the Phantombuster API to launch and manage agents.

## Functions

- `agentDelete` — Delete an agent by ID.
- `agentGetAll` — Get many agents of the current user's organization.
- `agentGetOutput` — Get the output of the most recent container of an agent.
- `agentGet` — Get an agent by ID.
- `agentLaunchSync` — Launch an agent and stream results.
- `agentLaunch` — Add an agent to the launch queue.
