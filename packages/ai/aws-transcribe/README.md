# @pikku/addon-aws-transcribe

Sends data to AWS Transcribe.

## Use it

```bash
bun add @pikku/addon-aws-transcribe
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'aws-transcribe', package: '@pikku/addon-aws-transcribe' })
```

## Variables

- `AWS_TRANSCRIBE_BASE_URL` — The base URL for the AWS Transcribe API.

## Credentials

Each user connects their own.

- `awsTranscribe` — Sends data to AWS Transcribe.

## Functions

- `transcriptionJobCreate` — Create a transcription job.
- `transcriptionJobDelete` — Delete a transcription job.
- `transcriptionJobGetAll` — Get many transcription jobs.
- `transcriptionJobGet` — Get a transcription job.
