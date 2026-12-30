# @pikku/addon-gitlab

Interact with the GitLab API.

## Use it

```bash
bun add @pikku/addon-gitlab
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'gitlab', package: '@pikku/addon-gitlab' })
```

## Variables

- `GITLAB_BASE_URL` — The base URL for the GitLab API.

## Credentials

Each user connects their own.

- `gitlab` — Interact with the GitLab API.

## Shared credentials

Connected once for the whole app.

- `gitlabWebhookSecret` — The secret token set on the GitLab webhook, which GitLab sends in X-Gitlab-Token.

## Functions

- `fileCreate` — Create a file.
- `fileDelete` — Delete a file.
- `fileEdit` — Edit a file.
- `fileGet` — Get a file.
- `fileList` — List files.
- `gitlabWebhookReceive` — Read a GitLab webhook into trigger events.
- `issueCreateComment` — Create a comment on an issue.
- `issueCreate` — Create an issue.
- `issueEdit` — Edit an issue.
- `issueGet` — Get an issue.
- `issueLock` — Lock an issue.
- `releaseCreate` — Create a release.
- `releaseDelete` — Delete a release.
- `releaseGetAll` — Get many releases.
- `releaseGet` — Get a release.
- `releaseUpdate` — Update a release.
- `repositoryGetIssues` — Get issues of a repository.
- `repositoryGet` — Get a repository.
- `userGetRepositories` — Get a user's repositories.
