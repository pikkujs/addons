# @pikku/addon-aws-s3

Files in AWS S3, or in any store that speaks the S3 API: Backblaze B2,
Cloudflare R2, DigitalOcean Spaces, SeaweedFS, MinIO.

It does two separate things. Use either one alone.

## Keep your app's files in S3

Name the module where you start or deploy the app, and set the environment. The
app needs no code for it, and you do not need to wire the add-on.

```bash
pikku dev --platform-services @pikku/addon-aws-s3/platform-services
pikku deploy plan --platformServices @pikku/addon-aws-s3/platform-services
```

| Variable                                                 | What it sets                                                        |
| -------------------------------------------------------- | ------------------------------------------------------------------- |
| `S3_BUCKET`                                              | The bucket. Without it the app keeps the `content` it has           |
| `S3_REGION`                                              | The region. Falls back to `AWS_REGION`                              |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`               | Left out, the AWS SDK finds them: environment, profile or role      |
| `S3_ENDPOINT`                                            | The address of a store other than AWS                               |
| `S3_FORCE_PATH_STYLE`                                    | `true` or `false`. Defaults to true with an endpoint                |
| `S3_PUBLIC_BUCKET`, `S3_PUBLIC_BASE_URL`                 | The bucket for public files, and where they are served from         |
| `S3_CLOUDFRONT_KEY_PAIR_ID`, `S3_CLOUDFRONT_PRIVATE_KEY` | Sign private links through CloudFront                               |
| `S3_CLOUDFRONT_BASE_URL`                                 | The CloudFront address. Needed with the two above |

### From your own platform services module

`S3Content` is a `ContentService`, so you can also build it yourself:

```typescript
import { pikkuPlatformServices } from '#pikku/setup'
import { ConsoleLogger } from '@pikku/core/services'
import { S3Content } from '@pikku/addon-aws-s3/content'

export const createPlatformServices = pikkuPlatformServices(
  async (env, services) => ({
    content: new S3Content(
      { bucketName: env.S3_BUCKET!, region: env.AWS_REGION! },
      services.logger ?? new ConsoleLogger()
    ),
  })
)
```

`bucketName` is the one real bucket. The buckets your functions name are folders
inside it.

| Option                   | What it does                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| `endpoint`               | The address of a store other than AWS                                                         |
| `forcePathStyle`         | Defaults to true with an `endpoint`                                                           |
| `credentials`            | Left out, the AWS SDK finds them: environment, profile or role                                |
| `publicBucketName`       | A second bucket, already readable by anyone, for public files                                 |
| `publicBaseUrl`          | Where public files are served from. Defaults to the bucket's own address |
| `cloudFront`             | Signs private links through CloudFront. Left out, they are S3 links that last at most 7 days |
| `uploadExpiresInSeconds` | How long an upload link works. Defaults to an hour                                            |

**Public files.** Without `publicBucketName` they go into `bucketName` with a
`public-read` ACL, which the bucket has to allow. Backblaze B2 and Cloudflare R2
have no ACL per file, so they need `publicBucketName`. R2 serves public files from an
address of its own, so it needs `publicBaseUrl` as well.

**Failures.** `writeFile`, `copyFile` and `deleteFile` log the error and return
`false`, so check what they return. Reading and signing throw.

### Backblaze B2

The same settings work as environment variables.

```typescript
new S3Content(
  {
    bucketName: 'my-app',
    publicBucketName: 'my-app-public',
    publicBaseUrl: 'https://my-app-public.s3.eu-central-003.backblazeb2.com',
    region: 'eu-central-003',
    endpoint: 'https://s3.eu-central-003.backblazeb2.com',
    credentials: { accessKeyId: keyId, secretAccessKey: applicationKey },
  },
  logger
)
```

B2 keeps old versions, so a deleted file is hidden, not removed. Set the bucket's
lifecycle rule to keep only the last version.

### Moving from `@pikku/aws-services`

The CloudFront keys were the third argument. They are now `cloudFront` in the
first one, with the distribution's address as `baseUrl`. Public links default to
the bucket's own address, where they used to be `https://` and the bucket's name:
set `publicBaseUrl` if you serve them from your own domain. A link that cannot be signed is now an error, where it used to come
back unsigned.

## Work with S3 from your functions

Wire the add-on to call S3 from functions, workflows and agents:

```typescript
wireAddon({ name: 's3', package: '@pikku/addon-aws-s3' })
```

- `s3ListBuckets`: list all buckets
- `s3CreateBucket`: create a bucket
- `s3DeleteBucket`: delete a bucket
- `s3ListObjects`: list objects in a bucket
- `s3GetObject`: download an object into your app's files
- `s3PutObject`: upload one of your app's files
- `s3DeleteObject`: delete an object
- `s3CopyObject`: copy an object

It reads the `S3_CREDENTIALS` secret: `accessKeyId`, `secretAccessKey`, and
optionally `region`, `endpoint` and `forcePathStyle`.
