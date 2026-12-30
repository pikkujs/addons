# @pikku/addon-aws-sns

awssns addon.

## Use it

```bash
bun add @pikku/addon-aws-sns
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'aws-sns', package: '@pikku/addon-aws-sns' })
```

## Variables

- `AWS_SNS_BASE_URL` — The base URL for the awssns API.

## Credentials

Each user connects their own.

- `awsSns` — awssns addon.

## Functions

- `publish` — Publish.
