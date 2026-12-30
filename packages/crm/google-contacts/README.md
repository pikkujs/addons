# @pikku/addon-google-contacts

Consume the Google Contacts (People) API.

## Use it

```bash
bun add @pikku/addon-google-contacts
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-contacts', package: '@pikku/addon-google-contacts' })
```

## Secrets

- `GOOGLE_CONTACTS_OAUTH_APP` — OAuth2 app client id and secret for Google Contacts. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_CONTACTS_BASE_URL` — The base URL for the Google Contacts API.

## Credentials

Each user connects their own.

- `googleContacts` — Connects a Google account so this app can use Google Contacts. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `contactCreate` — Create a contact.
- `contactDelete` — Delete a contact.
- `contactGetAll` — Get many contacts.
- `contactGet` — Get a contact.
- `contactUpdate` — Update a contact.
