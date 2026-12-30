# @pikku/addon-bannerbear

Generate images from templates with the Bannerbear API.

## Use it

```bash
bun add @pikku/addon-bannerbear
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'bannerbear', package: '@pikku/addon-bannerbear' })
```

## Variables

- `BANNERBEAR_BASE_URL` — The base URL for the Bannerbear API.

## Credentials

Each user connects their own.

- `bannerbear` — Generate images from templates with the Bannerbear API.

## Functions

- `imageCreate` — Create an image.
- `imageGet` — Get a specific image.
- `templateGetAll` — List templates.
- `templateGet` — Get a specific template.
