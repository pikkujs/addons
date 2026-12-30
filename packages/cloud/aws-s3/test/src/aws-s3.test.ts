import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stopSingletonServices } from '@pikku/core/utils'
import { s3GetObject } from '@pikku/addon-aws-s3'
import { rpcService } from '@pikku/core/rpc'
import { LocalSecretService } from '@pikku/core/services'
import { createSingletonServices } from './services.js'
import { credentials, startS3Server } from './s3-server.js'
import { Readable } from 'node:stream'

test('s3 addon', { timeout: 120_000 }, async (t) => {
  const server = await startS3Server()

  const secrets = new LocalSecretService()
  await secrets.setSecret('S3_CREDENTIALS', {
    ...credentials,
    region: 'us-east-1',
    endpoint: server.endpoint,
    forcePathStyle: true,
  })

  const singletonServices = await createSingletonServices({}, { secrets })
  // The add-on only reaches its own folder of the content store: its wired name.
  await singletonServices.content!.writeFile({
    bucket: 's3/files',
    key: 's3-upload.txt',
    stream: Readable.from(['Hello from S3 test!']),
  })
  const rpc = rpcService.getContextRPCService(singletonServices as any, {})

  try {
    await t.test('s3CreateBucket creates a bucket', async () => {
      const result = await rpc.invoke('s3:s3CreateBucket', {
        bucket: 'test-bucket',
      })
      assert.equal(result.success, true)
    })

    await t.test('s3ListBuckets lists buckets', async () => {
      const result = await rpc.invoke('s3:s3ListBuckets', {})
      assert.ok(result.count >= 1)
      assert.ok(result.buckets.some((b: any) => b.name === 'test-bucket'))
    })

    await t.test('s3PutObject uploads a file', async () => {
      const result = await rpc.invoke('s3:s3PutObject', {
        bucket: 'test-bucket',
        key: 'test-file.txt',
        contentBucket: 'files',
        contentKey: 's3-upload.txt',
        contentType: 'text/plain',
      })
      assert.ok(result.etag)
    })

    await t.test('s3ListObjects lists objects', async () => {
      const result = await rpc.invoke('s3:s3ListObjects', {
        bucket: 'test-bucket',
      })
      assert.ok(result.count >= 1)
      assert.ok(result.objects.some((o: any) => o.key === 'test-file.txt'))
    })

    await t.test('s3ListObjects with prefix', async () => {
      await rpc.invoke('s3:s3PutObject', {
        bucket: 'test-bucket',
        key: 'folder/nested.txt',
        contentBucket: 'files',
        contentKey: 's3-upload.txt',
      })
      const result = await rpc.invoke('s3:s3ListObjects', {
        bucket: 'test-bucket',
        prefix: 'folder/',
      })
      assert.ok(result.count >= 1)
      assert.ok(result.objects.some((o: any) => o.key === 'folder/nested.txt'))
    })

    await t.test('s3GetObject downloads a file', async () => {
      const result = await rpc.invoke('s3:s3GetObject', {
        bucket: 'test-bucket',
        key: 'test-file.txt',
        contentBucket: 'files',
        outputContentKey: 's3-downloaded.txt',
      })
      assert.equal(result.outputContentKey, 's3-downloaded.txt')
      assert.equal(result.contentType, 'text/plain')
      assert.ok(result.contentLength! > 0)
    })

    await t.test('s3CopyObject copies a file', async () => {
      const result = await rpc.invoke('s3:s3CopyObject', {
        sourceBucket: 'test-bucket',
        sourceKey: 'test-file.txt',
        destinationBucket: 'test-bucket',
        destinationKey: 'copied-file.txt',
      })
      assert.ok(result.etag)
    })

    await t.test('s3CopyObject copies a key with special characters', async () => {
      const name = 'folder/ü + 100%.txt'
      await rpc.invoke('s3:s3CopyObject', {
        sourceBucket: 'test-bucket',
        sourceKey: 'test-file.txt',
        destinationBucket: 'test-bucket',
        destinationKey: name,
      })
      const copy = await rpc.invoke('s3:s3CopyObject', {
        sourceBucket: 'test-bucket',
        sourceKey: name,
        destinationBucket: 'test-bucket',
        destinationKey: 'copied-file.txt',
      })
      assert.ok(copy.etag)
      await rpc.invoke('s3:s3DeleteObject', { bucket: 'test-bucket', key: name })
    })

    await t.test('s3GetObject fails when the file cannot be saved', async () => {
      await assert.rejects(
        async () =>
          (s3GetObject as any).func(
            {
              s3Client: { send: async () => ({ Body: null }) },
              content: { writeFile: async () => false },
            },
            { bucket: 'b', key: 'k', contentBucket: 'c', outputContentKey: 'out' }
          ),
        /Could not save/
      )
    })

    await t.test('s3DeleteObject deletes a file', async () => {
      const result = await rpc.invoke('s3:s3DeleteObject', {
        bucket: 'test-bucket',
        key: 'copied-file.txt',
      })
      assert.equal(result.success, true)
    })

    await t.test('s3DeleteObject and cleanup', async () => {
      await rpc.invoke('s3:s3DeleteObject', { bucket: 'test-bucket', key: 'test-file.txt' })
      await rpc.invoke('s3:s3DeleteObject', { bucket: 'test-bucket', key: 'folder/nested.txt' })

      const result = await rpc.invoke('s3:s3ListObjects', {
        bucket: 'test-bucket',
      })
      assert.equal(result.count, 0)
    })

    await t.test('s3DeleteBucket deletes a bucket', async () => {
      const result = await rpc.invoke('s3:s3DeleteBucket', {
        bucket: 'test-bucket',
      })
      assert.equal(result.success, true)
    })
  } finally {
    await stopSingletonServices()
    await server.stop()
  }
})
