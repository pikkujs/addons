import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  type S3ClientConfig,
} from '@aws-sdk/client-s3'
import { getSignedUrl as signCloudFrontURL } from '@aws-sdk/cloudfront-signer'
import { Upload } from '@aws-sdk/lib-storage'
import { getSignedUrl as presign } from '@aws-sdk/s3-request-presigner'
import {
  guessContentType,
  type BucketKeyArgs,
  type ContentFileInfo,
  type ContentService,
  type ContentVisibility,
  type CopyFileArgs,
  type GetDownloadURLArgs,
  type GetUploadURLArgs,
  type Logger,
  type SignContentKeyArgs,
  type SignURLArgs,
  type UploadURLResult,
  type WriteFileArgs,
} from '@pikku/core/services'

export interface S3ContentConfig {
  /**
   * The real S3 bucket. The buckets named in `ContentService` calls are stored
   * as path prefixes inside it.
   */
  bucketName: string
  region: string
  /** For a store other than AWS, such as Backblaze B2, Cloudflare R2 or MinIO. */
  endpoint?: string
  /** Defaults to true with a custom `endpoint`, false on AWS. */
  forcePathStyle?: boolean
  /** Left out, the AWS SDK finds them itself: environment, profile or role. */
  credentials?: S3ClientConfig['credentials']
  /**
   * A second bucket, already readable by anyone, that holds public content.
   * Needed on stores without per-object ACLs, such as Backblaze B2 and
   * Cloudflare R2. Left out, public content goes into `bucketName` with a
   * `public-read` ACL, which that bucket has to allow.
   */
  publicBucketName?: string
  /**
   * Where public content is served from. Defaults to the address of the bucket
   * that holds it, on AWS or on `endpoint`. Cloudflare R2 serves public files
   * from another address, so it has to be set there.
   */
  publicBaseUrl?: string
  /**
   * Signs private download links through CloudFront. Left out, they are
   * presigned S3 links, which last at most 7 days.
   */
  cloudFront?: {
    keyPairId: string
    privateKey: string
    /** The distribution's address, such as `https://d111.cloudfront.net`. */
    baseUrl: string
  }
  /** How long an upload link works. Defaults to an hour. */
  uploadExpiresInSeconds?: number
}

const PUBLIC_ACL = 'public-read'
const MAX_PRESIGN_SECONDS = 7 * 24 * 60 * 60
const DELETE_BATCH = 1000

const isAclRefused = (e: unknown): boolean =>
  e instanceof Error && e.name === 'AccessControlListNotSupported'

/** Keeps an app's files in S3, or in any store that speaks the S3 API. */
export class S3Content implements ContentService {
  private readonly s3: S3Client

  constructor(
    private readonly config: S3ContentConfig,
    private readonly logger: Logger
  ) {
    this.s3 = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle ?? !!config.endpoint,
      credentials: config.credentials,
      // The SDK otherwise signs the checksum of an empty body into every upload
      // link, and sends checksums that other S3 stores refuse.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    })
  }

  public async signURL(args: SignURLArgs): Promise<string> {
    const { cloudFront } = this.config
    if (!cloudFront) {
      throw new Error(
        'S3Content can only sign a URL through CloudFront. Set `cloudFront`, or use getDownloadURL.'
      )
    }
    return signCloudFrontURL({
      keyPairId: cloudFront.keyPairId,
      privateKey: cloudFront.privateKey,
      url: args.url,
      dateLessThan: args.dateLessThan.toISOString(),
      dateGreaterThan: args.dateGreaterThan?.toISOString(),
    })
  }

  public async signContentKey(args: SignContentKeyArgs): Promise<string> {
    const { cloudFront, bucketName, publicBaseUrl } = this.config
    if (args.visibility === 'public') {
      return this.urlFor(
        publicBaseUrl ?? this.bucketUrl(this.bucketFor('public')),
        args.bucket,
        args.contentKey
      )
    }
    if (cloudFront) {
      return this.signURL({
        url: this.urlFor(cloudFront.baseUrl, args.bucket, args.contentKey),
        dateLessThan: args.dateLessThan,
        dateGreaterThan: args.dateGreaterThan,
      })
    }
    const signingDate = args.dateGreaterThan ?? new Date()
    const expiresIn = Math.round(
      (args.dateLessThan.getTime() - signingDate.getTime()) / 1000
    )
    if (expiresIn < 1 || expiresIn > MAX_PRESIGN_SECONDS) {
      throw new Error(
        `An S3 download link lasts between 1 second and 7 days, not ${expiresIn} seconds. Set \`cloudFront\` for longer ones.`
      )
    }
    return presign(
      this.s3,
      new GetObjectCommand({
        Bucket: bucketName,
        Key: this.join(args.bucket, args.contentKey),
      }),
      { expiresIn, signingDate }
    )
  }

  public async getDownloadURL(args: GetDownloadURLArgs): Promise<string> {
    return this.signContentKey({
      bucket: args.bucket,
      contentKey: args.key,
      visibility: args.visibility,
      dateLessThan: new Date(
        Date.now() + (args.expiresInSeconds ?? 3600) * 1000
      ),
    })
  }

  public async getUploadURL(args: GetUploadURLArgs): Promise<UploadURLResult> {
    const acl = this.acl(args.visibility)
    const aclHeader = new Set(['x-amz-acl'])
    const uploadUrl = await presign(
      this.s3,
      new PutObjectCommand({
        Bucket: this.bucketFor(args.visibility),
        Key: this.join(args.bucket, args.fileKey),
        ContentType: args.contentType,
        ...acl,
      }),
      {
        expiresIn: this.config.uploadExpiresInSeconds ?? 3600,
        ...(acl.ACL
          ? { unhoistableHeaders: aclHeader, signableHeaders: aclHeader }
          : {}),
      }
    )
    return {
      uploadUrl,
      fileKey: args.fileKey,
      ...(acl.ACL ? { uploadHeaders: { 'x-amz-acl': acl.ACL } } : {}),
    }
  }

  public async writeFile(args: WriteFileArgs): Promise<boolean> {
    return this.upload(args, args.stream as Readable | ReadableStream)
  }

  public async copyFile(args: CopyFileArgs): Promise<boolean> {
    return this.upload(args, createReadStream(args.fromAbsolutePath))
  }

  public async readFile(
    args: BucketKeyArgs
  ): Promise<ReadableStream | NodeJS.ReadableStream> {
    return (await this.getBody(args)) as NodeJS.ReadableStream
  }

  public async readFileAsBuffer(args: BucketKeyArgs): Promise<Buffer> {
    const body = await this.getBody(args)
    return Buffer.from(await body.transformToByteArray())
  }

  public async deleteFile(args: BucketKeyArgs): Promise<boolean> {
    const Key = this.join(args.bucket, args.key)
    try {
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: this.bucketFor(args.visibility),
          Key,
        })
      )
      return true
    } catch (e) {
      this.logger.error(`Error deleting file, key: ${Key}`, e)
      return false
    }
  }

  public async deleteByPrefix(
    bucket: string,
    prefix: string,
    visibility?: ContentVisibility
  ): Promise<number> {
    const files = await this.listFileInfoByPrefix(bucket, prefix, visibility)
    let deleted = 0
    for (let i = 0; i < files.length; i += DELETE_BATCH) {
      const batch = files.slice(i, i + DELETE_BATCH)
      const { Errors: errors = [] } = await this.s3.send(
        new DeleteObjectsCommand({
          Bucket: this.bucketFor(visibility),
          Delete: {
            Objects: batch.map(({ key }) => ({ Key: this.join(bucket, key) })),
            Quiet: true,
          },
        })
      )
      for (const { Key, Message } of errors) {
        this.logger.error(`Error deleting file, key: ${Key}: ${Message}`)
      }
      deleted += batch.length - errors.length
    }
    return deleted
  }

  public async listFilesByPrefix(
    bucket: string,
    prefix: string,
    visibility?: ContentVisibility
  ): Promise<string[]> {
    const files = await this.listFileInfoByPrefix(bucket, prefix, visibility)
    return files.map(({ key }) => key)
  }

  public async listFileInfoByPrefix(
    bucket: string,
    prefix: string,
    visibility?: ContentVisibility
  ): Promise<ContentFileInfo[]> {
    const root = `${bucket}/`
    const files: ContentFileInfo[] = []
    let ContinuationToken: string | undefined
    do {
      const page = await this.s3.send(
        new ListObjectsV2Command({
          Bucket: this.bucketFor(visibility),
          Prefix: `${root}${prefix}`,
          ContinuationToken,
        })
      )
      for (const item of page.Contents ?? []) {
        if (!item.Key) continue
        const key = item.Key.slice(root.length)
        const contentType = guessContentType(key)
        files.push({
          key,
          size: item.Size ?? 0,
          lastModified: (item.LastModified ?? new Date(0)).toISOString(),
          ...(contentType ? { contentType } : {}),
        })
      }
      ContinuationToken = page.IsTruncated
        ? page.NextContinuationToken
        : undefined
    } while (ContinuationToken)
    return files
  }

  private join(bucket: string, key: string): string {
    return `${bucket}/${key}`
  }

  private urlFor(base: string, bucket: string, key: string): string {
    const path = this.join(bucket, key).split('/').map(encodeURIComponent)
    return `${base.replace(/\/+$/, '')}/${path.join('/')}`
  }

  /** The plain address of a bucket. */
  private bucketUrl(name: string): string {
    const { endpoint, region, forcePathStyle } = this.config
    const url = new URL(endpoint ?? `https://s3.${region}.amazonaws.com`)
    // AWS's certificate does not cover a bucket name with a dot in it.
    if (forcePathStyle ?? (!!endpoint || name.includes('.'))) {
      return `${url.href.replace(/\/+$/, '')}/${name}`
    }
    url.host = `${name}.${url.host}`
    return url.href
  }

  private bucketFor(visibility?: ContentVisibility): string {
    return visibility === 'public'
      ? (this.config.publicBucketName ?? this.config.bucketName)
      : this.config.bucketName
  }

  private acl(visibility?: ContentVisibility): { ACL?: typeof PUBLIC_ACL } {
    return visibility === 'public' && !this.config.publicBucketName
      ? { ACL: PUBLIC_ACL }
      : {}
  }

  private async getBody(args: BucketKeyArgs) {
    const { Body } = await this.s3.send(
      new GetObjectCommand({
        Bucket: this.bucketFor(args.visibility),
        Key: this.join(args.bucket, args.key),
      })
    )
    if (!Body) throw new Error('No body returned from S3')
    return Body
  }

  /**
   * A plain put needs the length up front, which a stream does not have. This
   * sends a small file in one request and a large one in 5 MB parts, so neither
   * is held in memory whole.
   */
  private async upload(
    args: BucketKeyArgs,
    Body: Readable | ReadableStream
  ): Promise<boolean> {
    const Bucket = this.bucketFor(args.visibility)
    const Key = this.join(args.bucket, args.key)
    try {
      await new Upload({
        client: this.s3,
        params: { Bucket, Key, Body, ...this.acl(args.visibility) },
      }).done()
      return true
    } catch (e) {
      if (isAclRefused(e)) {
        throw new Error(
          `S3 bucket '${Bucket}' does not allow ACLs, so public content cannot be stored in it. Set \`publicBucketName\` to a bucket anyone can read, or enable ACLs on this one.`,
          { cause: e }
        )
      }
      this.logger.error(`Error writing file, key: ${Key}`, e)
      return false
    }
  }
}
