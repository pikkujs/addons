# @pikku/addon-strava

Consume the Strava API.

## Use it

```bash
bun add @pikku/addon-strava
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'strava', package: '@pikku/addon-strava' })
```

## Secrets

- `STRAVA_OAUTH_APP` — OAuth2 app client id and secret for Strava.

## Variables

- `STRAVA_BASE_URL` — The base URL for the Strava API.

## Credentials

Each user connects their own.

- `strava` — Consume the Strava API.

## Shared credentials

Connected once for the whole app.

- `stravaWebhookSecret` — The verify_token given when the push subscription was created.

## Functions

- `activityCreate` — Create a new activity.
- `activityGetAll` — Get many activities.
- `activityGetComments` — Get all activity comments.
- `activityGetKudos` — Get all activity kudos.
- `activityGetLaps` — Get all activity laps.
- `activityGetZones` — Get all activity zones.
- `activityGet` — Get an activity.
- `activityUpdate` — Update an activity.
- `stravaWebhookReceive` — Read a Strava webhook into trigger events.
