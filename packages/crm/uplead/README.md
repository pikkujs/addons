# @pikku/addon-uplead

uplead addon.

## Use it

```bash
bun add @pikku/addon-uplead
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'uplead', package: '@pikku/addon-uplead' })
```

## Variables

- `UPLEAD_BASE_URL` — The base URL for the uplead API.

## Credentials

Each user connects their own.

- `uplead` — uplead addon.

## Functions

- `companyEnrich` — Company enrich.
- `personEnrich` — Person enrich.
