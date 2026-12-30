# @pikku/addon-airtop

Scrape and control any site with Airtop.

## Use it

```bash
bun add @pikku/addon-airtop
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'airtop', package: '@pikku/addon-airtop' })
```

## Variables

- `AIRTOP_BASE_URL` — The base URL for the Airtop API.

## Credentials

Each user connects their own.

- `airtop` — Scrape and control any site with Airtop.

## Functions

- `agentRun` — Run an Airtop agent.
- `extractionGetPaginated` — Extract paginated data.
- `extractionQuery` — Query a page.
- `extractionScrape` — Scrape page content.
- `fileDelete` — Delete a file.
- `fileGetMany` — Get many files.
- `fileGet` — Get a file.
- `fileLoad` — Load a file into a session.
- `fileUpload` — Upload a file.
- `interactionClick` — Click an element.
- `interactionFill` — Fill a form via automation.
- `interactionHover` — Hover over an element.
- `interactionType` — Type text into an element.
- `sessionCreate` — Create a session.
- `sessionSave` — Save profile on session termination.
- `sessionTerminate` — Terminate a session.
- `windowClose` — Close a window.
- `windowCreate` — Create a window.
- `windowLoad` — Load a URL in a window.
- `windowTakeScreenshot` — Take a screenshot of a window.
