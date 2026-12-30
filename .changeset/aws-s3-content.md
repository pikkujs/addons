---
'@pikku/addon-aws-s3': minor
---

Keep an app's files in S3: pass `--platform-services @pikku/addon-aws-s3/platform-services` and set `S3_BUCKET`, or build `S3Content` from `@pikku/addon-aws-s3/content` yourself. It works with AWS and with other stores that speak the S3 API, and replaces `S3Content` in `@pikku/aws-services` and `B2Content` in `@pikku/backblaze`.

The add-on's functions are now the ones from `@pikku/addon-s3`, which this package replaces. The earlier ones called addresses that S3 does not have.
