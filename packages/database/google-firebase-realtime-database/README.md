# @pikku/addon-google-firebase-realtime-database

firebase addon.

## Use it

```bash
bun add @pikku/addon-google-firebase-realtime-database
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-firebase-realtime-database', package: '@pikku/addon-google-firebase-realtime-database' })
```

## Variables

- `GOOGLE_FIREBASE_REALTIME_DATABASE_BASE_URL` — The base URL for the Firebase Realtime DB API.

## Credentials

Each user connects their own.

- `googleFirebaseRealtimeDatabase` — firebase addon.

## Functions

- `create` — Create.
- `deleteRecord` — Delete record.
- `get` — Get.
- `push` — Push.
- `update` — Update.
