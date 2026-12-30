# @pikku/addon-quickchart

Create chart images via the QuickChart API.

## Use it

```bash
bun add @pikku/addon-quickchart
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'quickchart', package: '@pikku/addon-quickchart' })
```

## Variables

- `QUICKCHART_BASE_URL` — The base URL for the QuickChart API.

## Credentials

Each user connects their own.

- `quickchart` — Create chart images via the QuickChart API.

## Functions

- `chartCreate` — Render a chart image from a Chart.js configuration.
