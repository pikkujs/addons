# @pikku/addon-google-firebase-cloud-firestore

Interact with Google Firebase Cloud Firestore.

## Use it

```bash
bun add @pikku/addon-google-firebase-cloud-firestore
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-firebase-cloud-firestore', package: '@pikku/addon-google-firebase-cloud-firestore' })
```

## Secrets

- `GOOGLE_FIREBASE_CLOUD_FIRESTORE_OAUTH_APP` — OAuth2 app client id and secret for Google Cloud Firestore. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_FIREBASE_CLOUD_FIRESTORE_BASE_URL` — The base URL for the Google Cloud Firestore API.

## Credentials

Each user connects their own.

- `googleFirebaseCloudFirestore` — Connects a Google account so this app can use Google Cloud Firestore. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `collectionGetAll` — List collection ids.
- `documentCreate` — Create a document.
- `documentDelete` — Delete a document.
- `documentGetAll` — Get all documents.
- `documentGet` — Get documents.
- `documentQuery` — Query documents.
- `documentUpsert` — Upsert documents.
