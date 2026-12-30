# @pikku/addon-bitly

bitly addon.

## Use it

```bash
bun add @pikku/addon-bitly
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'bitly', package: '@pikku/addon-bitly' })
```

## Variables

- `BITLY_BASE_URL` — The base URL for the bitly API.

## Credentials

Each user connects their own.

- `bitly` — bitly addon.

## Functions

- `linkCreate` — Link create.
- `linkGet` — Link get.
- `linkUpdate` — Link update.
