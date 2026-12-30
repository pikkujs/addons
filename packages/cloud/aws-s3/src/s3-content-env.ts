import type { S3ContentConfig } from './services/s3-content.service.js'

type Env = Record<string, string | undefined>

/** Both values, or neither. One without the other is a mistake worth stopping for. */
const pair = (env: Env, first: string, second: string) => {
  const a = env[first]
  const b = env[second]
  if (!a && !b) return undefined
  if (!a || !b) {
    throw new Error(`${a ? first : second} is set without ${a ? second : first}`)
  }
  return [a, b] as const
}

const flag = (env: Env, name: string): boolean | undefined => {
  const value = env[name]
  if (!value) return undefined
  if (value !== 'true' && value !== 'false') {
    throw new Error(`${name} must be true or false`)
  }
  return value === 'true'
}

/** The `S3Content` config the environment names, or undefined without `S3_BUCKET`. */
export const s3ContentConfigFromEnv = (
  env: Env
): S3ContentConfig | undefined => {
  if (!env.S3_BUCKET) return undefined
  const region = env.S3_REGION || env.AWS_REGION
  if (!region) throw new Error('S3_BUCKET needs S3_REGION or AWS_REGION')
  const keys = pair(env, 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY')
  const cloudFront = pair(
    env,
    'S3_CLOUDFRONT_KEY_PAIR_ID',
    'S3_CLOUDFRONT_PRIVATE_KEY'
  )
  if (cloudFront && !env.S3_CLOUDFRONT_BASE_URL) {
    throw new Error('S3_CLOUDFRONT_KEY_PAIR_ID needs S3_CLOUDFRONT_BASE_URL')
  }
  return {
    bucketName: env.S3_BUCKET,
    region,
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: flag(env, 'S3_FORCE_PATH_STYLE'),
    credentials: keys && { accessKeyId: keys[0], secretAccessKey: keys[1] },
    publicBucketName: env.S3_PUBLIC_BUCKET || undefined,
    publicBaseUrl: env.S3_PUBLIC_BASE_URL || undefined,
    cloudFront: cloudFront && {
      keyPairId: cloudFront[0],
      // Many hosts keep a key on one line, with its line breaks written as \n.
      privateKey: cloudFront[1].replaceAll('\\n', '\n'),
      baseUrl: env.S3_CLOUDFRONT_BASE_URL!,
    },
  }
}
