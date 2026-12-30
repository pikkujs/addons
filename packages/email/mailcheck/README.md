# @pikku/addon-mailcheck

Mailcheck addon.

## Use it

```bash
bun add @pikku/addon-mailcheck
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mailcheck', package: '@pikku/addon-mailcheck' })
```

## Variables

- `MAILCHECK_BASE_URL` — The base URL for the Mailcheck API.

## Credentials

Each user connects their own.

- `mailcheck` — Mailcheck addon.

## Functions

- `emailCheck` — Email check.
