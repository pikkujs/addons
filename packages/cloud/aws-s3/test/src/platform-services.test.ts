import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import { Readable } from 'node:stream'
import { CreateBucketCommand, S3Client } from '@aws-sdk/client-s3'
import { createPlatformServices } from '@pikku/addon-aws-s3/platform-services'
import { credentials, startS3Server } from './s3-server.js'

const context = { requiredServices: [] }
const host = (env: Record<string, string>) =>
  createPlatformServices(env, {}, context)

describe('platform services', () => {
  test('without S3_BUCKET the app keeps the content it has', async () => {
    assert.deepEqual(await host({ AWS_REGION: 'us-east-1' }), {})
  })

  test('refuses half a configuration', async () => {
    const base = { S3_BUCKET: 'app', S3_REGION: 'us-east-1' }
    await assert.rejects(async () => host({ S3_BUCKET: 'app' }), /S3_REGION/)
    await assert.rejects(
      async () => host({ ...base, S3_ACCESS_KEY_ID: 'id' }),
      /S3_ACCESS_KEY_ID is set without S3_SECRET_ACCESS_KEY/
    )
    await assert.rejects(
      async () => host({ ...base, S3_CLOUDFRONT_PRIVATE_KEY: 'very-secret' }),
      (e: Error) =>
        /without S3_CLOUDFRONT_KEY_PAIR_ID/.test(e.message) &&
        !e.message.includes('very-secret')
    )
    await assert.rejects(
      async () => host({ ...base, S3_FORCE_PATH_STYLE: 'yes' }),
      /true or false/
    )
    await assert.rejects(
      async () =>
        host({
          ...base,
          S3_CLOUDFRONT_KEY_PAIR_ID: 'K1',
          S3_CLOUDFRONT_PRIVATE_KEY: 'very-secret',
        }),
      /S3_CLOUDFRONT_BASE_URL/
    )
  })

  test('takes a CloudFront key written on one line', async () => {
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    })
    const { content } = await host({
      S3_BUCKET: 'app',
      S3_REGION: 'us-east-1',
      S3_CLOUDFRONT_KEY_PAIR_ID: 'K1',
      S3_CLOUDFRONT_PRIVATE_KEY: privateKey.replaceAll('\n', '\\n'),
      S3_CLOUDFRONT_BASE_URL: 'https://cdn.test',
    })
    const url = await content!.getDownloadURL({ bucket: 'docs', key: 'a' })
    assert.match(url, /^https:\/\/cdn\.test\/docs\/a\?.*Signature=/)
  })
})

describe('platform services on a real server', { timeout: 120_000 }, () => {
  let server: Awaited<ReturnType<typeof startS3Server>>
  before(async () => {
    server = await startS3Server()
    const client = new S3Client({
      region: 'us-east-1',
      endpoint: server.endpoint,
      forcePathStyle: true,
      credentials,
    })
    await client.send(new CreateBucketCommand({ Bucket: 'app' }))
    client.destroy()
  })
  after(() => server?.stop())

  test('the environment alone gives the app its content', async () => {
    const { content } = await host({
      S3_BUCKET: 'app',
      S3_REGION: 'us-east-1',
      S3_ENDPOINT: server.endpoint,
      S3_ACCESS_KEY_ID: credentials.accessKeyId,
      S3_SECRET_ACCESS_KEY: credentials.secretAccessKey,
    })
    assert.ok(content)
    const file = { bucket: 'docs', key: 'note.txt' }
    assert.equal(
      await content.writeFile({ ...file, stream: Readable.from(['hello']) }),
      true
    )
    assert.equal((await content.readFileAsBuffer(file)).toString(), 'hello')
    const url = await content.getDownloadURL(file)
    assert.equal(await (await fetch(url)).text(), 'hello')
  })
})
