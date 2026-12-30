import { S3Client } from '@aws-sdk/client-s3'
import type { S3Secrets } from './aws-s3.secret.js'
import { pikkuAddonServices } from '#pikku/addon/setup'

export const createSingletonServices = pikkuAddonServices(async (_config, { secrets, content }) => {
  const creds = (await secrets.getSecret('S3_CREDENTIALS')).reveal()

  const s3Client = new S3Client({
    region: creds.region ?? 'us-east-1',
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
    },
    endpoint: creds.endpoint,
    forcePathStyle: creds.forcePathStyle ?? !!creds.endpoint,
  })

  return {
    s3Client,
    content,
    stop: async () => {
      s3Client.destroy()
    },
  }
})
