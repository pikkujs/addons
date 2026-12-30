# @pikku/addon-zoom

Zoom meetings API.

## Use it

```bash
bun add @pikku/addon-zoom
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'zoom', package: '@pikku/addon-zoom' })
```

## Secrets

- `ZOOM_OAUTH_APP` — OAuth2 app client id and secret for Zoom.

## Variables

- `ZOOM_BASE_URL` — The base URL for the Zoom API.

## Credentials

Each user connects their own.

- `zoom` — Zoom meetings API.

## Shared credentials

Connected once for the whole app.

- `zoomWebhookSecret` — The app's webhook secret token.

## Functions

- `meetingCreate` — Create a meeting.
- `meetingDelete` — Delete a meeting.
- `meetingGetAll` — Get many meetings.
- `meetingGet` — Get a meeting.
- `meetingUpdate` — Update a meeting.
- `zoomWebhookReceive` — Read a Zoom webhook into trigger events.
