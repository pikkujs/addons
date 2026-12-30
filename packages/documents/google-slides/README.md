# @pikku/addon-google-slides

Consume the Google Slides API.

## Use it

```bash
bun add @pikku/addon-google-slides
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-slides', package: '@pikku/addon-google-slides' })
```

## Secrets

- `GOOGLE_SLIDES_OAUTH_APP` — OAuth2 app client id and secret for Google Slides. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_SLIDES_BASE_URL` — The base URL for the Google Slides API.

## Credentials

Each user connects their own.

- `googleSlides` — Connects a Google account so this app can use Google Slides. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `pageGetThumbnail` — Get the thumbnail for a page.
- `pageGet` — Get a page.
- `presentationCreate` — Create a presentation.
- `presentationGetSlides` — Get presentation slides.
- `presentationGet` — Get a presentation.
- `presentationReplaceText` — Replace text in a presentation.
