# @pikku/addon-hunter

Consume the Hunter email finder API.

## Use it

```bash
bun add @pikku/addon-hunter
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'hunter', package: '@pikku/addon-hunter' })
```

## Variables

- `HUNTER_BASE_URL` — The base URL for the Hunter API.

## Credentials

Each user connects their own.

- `hunter` — Consume the Hunter email finder API.

## Functions

- `domainSearch` — Get every email address found on the internet using a given domain name.
- `emailFinder` — Find the most likely email address from a domain, a first name and a last name.
- `emailVerifier` — Verify the deliverability of an email address.
