# @pikku/addon-aws-sqs

awssqs addon.

## Use it

```bash
bun add @pikku/addon-aws-sqs
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'aws-sqs', package: '@pikku/addon-aws-sqs' })
```

## Variables

- `AWS_SQS_BASE_URL` — The base URL for the awssqs API.

## Credentials

Each user connects their own.

- `awsSqs` — awssqs addon.

## Functions

- `sendMessage` — Send message.
