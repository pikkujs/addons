# @pikku/addon-philips-hue

philipshue addon.

## Use it

```bash
bun add @pikku/addon-philips-hue
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'philips-hue', package: '@pikku/addon-philips-hue' })
```

## Variables

- `PHILIPS_HUE_BASE_URL` — The base URL for the philipshue API.

## Credentials

Each user connects their own.

- `philipsHue` — philipshue addon.

## Functions

- `lightDelete` — Light delete.
- `lightGetAll` — Light get all.
- `lightGet` — Light get.
- `lightUpdate` — Light update.
