# @pikku/addon-google-cloud-natural-language

Consume the Google Cloud Natural Language API.

## Use it

```bash
bun add @pikku/addon-google-cloud-natural-language
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-cloud-natural-language', package: '@pikku/addon-google-cloud-natural-language' })
```

## Secrets

- `GOOGLE_CLOUD_NATURAL_LANGUAGE_OAUTH_APP` — OAuth2 app client id and secret for Google Cloud Natural Language. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_CLOUD_NATURAL_LANGUAGE_BASE_URL` — The base URL for the Google Cloud Natural Language API.

## Credentials

Each user connects their own.

- `googleCloudNaturalLanguage` — Connects a Google account so this app can use Google Cloud Natural Language. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `analyzeSentiment` — Analyze the sentiment of a document.
