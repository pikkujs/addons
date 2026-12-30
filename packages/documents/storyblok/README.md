# @pikku/addon-storyblok

Consume the Storyblok headless CMS Management API.

## Use it

```bash
bun add @pikku/addon-storyblok
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'storyblok', package: '@pikku/addon-storyblok' })
```

## Variables

- `STORYBLOK_BASE_URL` — The base URL for the Storyblok API.

## Credentials

Each user connects their own.

- `storyblok` — Consume the Storyblok headless CMS Management API.

## Shared credentials

Connected once for the whole app.

- `storyblokWebhookSecret` — The webhook's secret.

## Functions

- `storyDelete` — Delete a story.
- `storyGetAll` — Get many stories.
- `storyGet` — Get a story.
- `storyPublish` — Publish a story.
- `storyUnpublish` — Unpublish a story.
- `storyblokWebhookReceive` — Read a Storyblok webhook into trigger events.
