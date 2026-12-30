# @pikku/addon-open-thesaurus

openthesaurus addon.

## Use it

```bash
bun add @pikku/addon-open-thesaurus
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'open-thesaurus', package: '@pikku/addon-open-thesaurus' })
```

## Variables

- `OPEN_THESAURUS_BASE_URL` — The base URL for the openthesaurus API.

## Credentials

Each user connects their own.

- `openThesaurus` — openthesaurus addon.

## Functions

- `getSynonyms` — Get synonyms.
