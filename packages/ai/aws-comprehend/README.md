# @pikku/addon-aws-comprehend

Amazon Comprehend text analysis for Pikku.

## Use it

```bash
bun add @pikku/addon-aws-comprehend
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'aws-comprehend', package: '@pikku/addon-aws-comprehend' })
```

## Variables

- `AWS_COMPREHEND_BASE_URL` — The base URL for the AWS Comprehend API.

## Credentials

Each user connects their own.

- `awsComprehend` — Amazon Comprehend text analysis for Pikku.

## Functions

- `detectDominantLanguage` — Detect the dominant language of a text.
- `detectEntities` — Detect named entities in a text.
- `detectSentiment` — Analyze the sentiment of a text.
