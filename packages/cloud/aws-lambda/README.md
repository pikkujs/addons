# @pikku/addon-aws-lambda

awslambda addon.

## Use it

```bash
bun add @pikku/addon-aws-lambda
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'aws-lambda', package: '@pikku/addon-aws-lambda' })
```

## Variables

- `AWS_LAMBDA_BASE_URL` — The base URL for the awslambda API.

## Credentials

Each user connects their own.

- `awsLambda` — awslambda addon.

## Functions

- `invoke` — Invoke.
