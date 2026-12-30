# @pikku/addon-google-docs

Google Docs integration for Pikku.

## Use it

```bash
bun add @pikku/addon-google-docs
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-docs', package: '@pikku/addon-google-docs' })
```

## Secrets

- `GOOGLE_DOCS_OAUTH_APP` — OAuth2 app client id and secret for Google Docs. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_DOCS_BASE_URL` — The base URL for the Google Docs API.

## Credentials

Each user connects their own.

- `googleDocs` — Connects a Google account so this app can use Google Docs. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Functions

- `docsDocumentsBatchUpdate` — Applies one or more updates to the document. Each request is validated before being applied. If any request is not valid, then the entire request will fail and nothing will be applied. Some requests have replies to give you some information about how they are applied. Other requests do not need to return information; these each return an empty reply. The order of replies matches that of the requests. For example, suppose you call batchUpdate with four updates, and only the third one returns information. The response would have two empty replies, the reply to the third request, and another empty reply, in that order. Because other users may be editing the document, the document might not exactly reflect your changes: your changes may be altered with respect to collaborator changes. If there are no collaborators, the document should reflect your changes. In any case, the updates in your request are guaranteed to be applied together atomically.
- `docsDocumentsCreate` — Creates a blank document using the title given in the request. Other fields in the request, including any provided content, are ignored. Returns the created document.
- `docsDocumentsGet` — Gets the latest version of the specified document.
