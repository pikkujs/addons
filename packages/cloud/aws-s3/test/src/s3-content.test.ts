import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { CreateBucketCommand, S3Client } from '@aws-sdk/client-s3'
import { S3Content, type S3ContentConfig } from '@pikku/addon-aws-s3/content'
import { credentials, startS3Server } from './s3-server.js'

const errors: unknown[] = []
const logger = {
  info: () => {},
  warn: () => {},
  debug: () => {},
  error: (...args: unknown[]) => errors.push(args),
} as any

const make = (config: Partial<S3ContentConfig> = {}) =>
  new S3Content(
    { bucketName: 'private', region: 'us-east-1', credentials, ...config },
    logger
  )

/** Answers every S3 request from `reply` and records what was sent. */
const intercept = (content: S3Content, reply: (name: string) => unknown) => {
  const sent: { name: string; input: any }[] = []
  ;(content as any).s3.send = async (command: any) => {
    sent.push({ name: command.constructor.name, input: command.input })
    return reply(command.constructor.name)
  }
  return sent
}

const soon = () => new Date(Date.now() + 60_000)

describe('S3Content against a real server', { timeout: 120_000 }, () => {
  let server: Awaited<ReturnType<typeof startS3Server>>
  let content: S3Content

  before(async () => {
    server = await startS3Server()
    content = make({
      endpoint: server.endpoint,
      publicBucketName: 'public',
      publicBaseUrl: `${server.endpoint}/public`,
    })
    const client = new S3Client({
      region: 'us-east-1',
      endpoint: server.endpoint,
      forcePathStyle: true,
      credentials,
    })
    for (const Bucket of ['private', 'public']) {
      await client.send(new CreateBucketCommand({ Bucket }))
    }
    client.destroy()
  })
  after(() => server?.stop())

  const readBack = (key: string) =>
    content.readFileAsBuffer({ bucket: 'docs', key })

  test('stores a small stream of unknown length', async () => {
    const stream = Readable.from([Buffer.from('hello '), Buffer.from('there')])
    assert.equal(
      await content.writeFile({ bucket: 'docs', key: 'small.txt', stream }),
      true
    )
    assert.equal((await readBack('small.txt')).toString(), 'hello there')
  })

  test('stores a web stream and an empty one', async () => {
    const stream = new Blob(['from the web']).stream() as ReadableStream
    assert.ok(await content.writeFile({ bucket: 'docs', key: 'web', stream }))
    assert.equal((await readBack('web')).toString(), 'from the web')

    const empty = Readable.from([])
    assert.ok(
      await content.writeFile({ bucket: 'docs', key: 'empty', stream: empty })
    )
    assert.equal((await readBack('empty')).length, 0)
  })

  test('stores a stream too large for one part', async () => {
    const bytes = randomBytes(12 * 1024 * 1024)
    const chunks = function* () {
      for (let i = 0; i < bytes.length; i += 65_536) {
        yield bytes.subarray(i, i + 65_536)
      }
    }
    const stream = Readable.from(chunks())
    assert.ok(await content.writeFile({ bucket: 'docs', key: 'large', stream }))
    assert.ok((await readBack('large')).equals(bytes))
  })

  test('returns false when the source stream breaks, and keeps no file', async () => {
    const stream = Readable.from(
      (async function* () {
        yield Buffer.from('half')
        throw new Error('source broke')
      })()
    )
    assert.equal(
      await content.writeFile({ bucket: 'docs', key: 'broken', stream }),
      false
    )
    await assert.rejects(readBack('broken'))
  })

  test('stores a file from disk, and returns false for a missing one', async () => {
    const dir = await mkdtemp(join(tmpdir(), 's3-content-'))
    try {
      const fromAbsolutePath = join(dir, 'a.txt')
      await writeFile(fromAbsolutePath, 'from disk')
      const target = { bucket: 'docs', key: 'copied.txt' }
      assert.equal(await content.copyFile({ ...target, fromAbsolutePath }), true)
      assert.equal((await readBack('copied.txt')).toString(), 'from disk')
      assert.equal(
        await content.copyFile({
          bucket: 'docs',
          key: 'missing',
          fromAbsolutePath: join(dir, 'missing'),
        }),
        false
      )
    } finally {
      await rm(dir, { recursive: true })
    }
  })

  test('takes an upload through its link, and gives it back through one', async () => {
    const key = 'folder/a b#1.txt'
    const { uploadUrl, uploadHeaders } = await content.getUploadURL({
      bucket: 'docs',
      fileKey: key,
      contentType: 'text/plain',
    })
    assert.equal(uploadHeaders, undefined)
    const put = await fetch(uploadUrl, {
      method: 'PUT',
      body: 'uploaded',
      headers: { 'Content-Type': 'text/plain' },
    })
    assert.equal(put.status, 200)

    const url = await content.getDownloadURL({ bucket: 'docs', key })
    const got = await fetch(url)
    assert.equal(got.status, 200)
    assert.equal(await got.text(), 'uploaded')

    const unsigned = await fetch(url.split('?')[0]!)
    assert.equal(unsigned.status, 403)
  })

  test('a download link stops working when it expires', async () => {
    const url = await content.getDownloadURL({
      bucket: 'docs',
      key: 'small.txt',
      expiresInSeconds: 1,
    })
    await new Promise((resolve) => setTimeout(resolve, 2500))
    assert.equal((await fetch(url)).status, 403)
  })

  test('keeps public files in the public bucket, at a plain address', async () => {
    const file = { bucket: 'docs', key: 'logo 1.txt', visibility: 'public' } as const
    const { uploadUrl, uploadHeaders } = await content.getUploadURL({
      bucket: file.bucket,
      fileKey: file.key,
      contentType: 'text/plain',
      visibility: 'public',
    })
    assert.equal(uploadHeaders, undefined)
    assert.equal(
      (await fetch(uploadUrl, { method: 'PUT', body: 'for everyone' })).status,
      200
    )
    const url = await content.getDownloadURL(file)
    assert.equal(url, `${server.endpoint}/public/docs/logo%201.txt`)
    assert.equal(await (await fetch(url)).text(), 'for everyone')

    await assert.rejects(readBack(file.key))
    assert.deepEqual(await content.listFilesByPrefix('docs', 'logo', 'public'), [
      file.key,
    ])
    assert.equal(await content.deleteFile(file), true)
    assert.deepEqual(
      await content.listFilesByPrefix('docs', 'logo', 'public'),
      []
    )
  })

  test('lists and deletes by prefix inside one bucket', async () => {
    for (const [bucket, key] of [
      ['lists', 'p/1.png'],
      ['lists', 'p/2'],
      ['lists', 'other'],
      ['lists2', 'p/1.png'],
    ] as const) {
      await content.writeFile({ bucket, key, stream: Readable.from(['abc']) })
    }
    const infos = await content.listFileInfoByPrefix('lists', 'p/')
    assert.deepEqual(
      infos.map(({ key, size, contentType }) => ({ key, size, contentType })),
      [
        { key: 'p/1.png', size: 3, contentType: 'image/png' },
        { key: 'p/2', size: 3, contentType: undefined },
      ]
    )
    assert.equal(await content.deleteByPrefix('lists', 'p/'), 2)
    assert.deepEqual(await content.listFilesByPrefix('lists', ''), ['other'])
    assert.deepEqual(await content.listFilesByPrefix('lists2', ''), ['p/1.png'])
  })
})

describe('public addresses', () => {
  const link = (config: Partial<S3ContentConfig>) =>
    make(config).getDownloadURL({
      bucket: 'docs',
      key: 'a.png',
      visibility: 'public',
    })

  test('without a base URL they point at the bucket itself', async () => {
    assert.equal(
      await link({}),
      'https://private.s3.us-east-1.amazonaws.com/docs/a.png'
    )
    assert.equal(
      await link({ publicBucketName: 'files.example.com' }),
      'https://s3.us-east-1.amazonaws.com/files.example.com/docs/a.png'
    )
    assert.equal(
      await link({ publicBucketName: 'open', endpoint: 'https://s3.test:9000/' }),
      'https://s3.test:9000/open/docs/a.png'
    )
    assert.equal(
      await link({ endpoint: 'https://s3.test', forcePathStyle: false }),
      'https://private.s3.test/docs/a.png'
    )
  })
})

describe('S3Content', () => {
  test('without a public bucket, public files get a public-read ACL', async () => {
    const content = make()
    const upload = {
      bucket: 'docs',
      fileKey: 'a.png',
      contentType: 'image/png',
    }
    const open = await content.getUploadURL({ ...upload, visibility: 'public' })
    const query = new URL(open.uploadUrl).searchParams
    assert.deepEqual(open.uploadHeaders, { 'x-amz-acl': 'public-read' })
    assert.match(query.get('X-Amz-SignedHeaders')!, /x-amz-acl/)
    assert.equal(query.get('x-amz-acl'), null)

    const closed = await content.getUploadURL(upload)
    assert.equal(closed.uploadHeaders, undefined)
    assert.doesNotMatch(closed.uploadUrl, /x-amz-acl/)
  })

  test('an upload link lasts as long as it is set to, and signs no checksum', async () => {
    const upload = { bucket: 'docs', fileKey: 'a', contentType: 'text/plain' }
    const link = async (config?: Partial<S3ContentConfig>) =>
      new URL((await make(config).getUploadURL(upload)).uploadUrl).searchParams
    assert.equal((await link()).get('X-Amz-Expires'), '3600')
    const short = await link({ uploadExpiresInSeconds: 60 })
    assert.equal(short.get('X-Amz-Expires'), '60')
    assert.equal(short.get('x-amz-checksum-crc32'), null)
  })

  test('a bucket that refuses ACLs gives a clear error', async () => {
    const content = make()
    ;(content as any).s3.send = async () => {
      throw Object.assign(new Error('x'), {
        name: 'AccessControlListNotSupported',
      })
    }
    await assert.rejects(
      content.writeFile({
        bucket: 'docs',
        key: 'a',
        stream: Readable.from(['a']),
        visibility: 'public',
      }),
      /does not allow ACLs/
    )
  })

  test('counts only the files that were really deleted', async () => {
    const content = make()
    intercept(content, (name) =>
      name === 'ListObjectsV2Command'
        ? { Contents: [{ Key: 'docs/1' }, { Key: 'docs/2' }] }
        : { Errors: [{ Key: 'docs/2', Message: 'locked' }] }
    )
    assert.equal(await content.deleteByPrefix('docs', ''), 1)
    assert.match(String(errors.at(-1)), /docs\/2: locked/)
  })

  test('signs private links through CloudFront when it is set', async () => {
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
    })
    const content = make({
      cloudFront: { keyPairId: 'K1', privateKey, baseUrl: 'https://cdn.test/' },
    })
    const url = new URL(
      await content.getDownloadURL({ bucket: 'docs', key: 'a b.png' })
    )
    assert.equal(url.origin + url.pathname, 'https://cdn.test/docs/a%20b.png')
    assert.equal(url.searchParams.get('Key-Pair-Id'), 'K1')
    assert.ok(url.searchParams.get('Signature'))
  })

  test('never hands out an unsigned link when signing fails', async () => {
    const url = 'https://cdn.test/docs/a'
    const broken = make({
      cloudFront: {
        keyPairId: 'K1',
        privateKey: 'not a key',
        baseUrl: 'https://cdn.test',
      },
    })
    await assert.rejects(broken.signURL({ url, dateLessThan: soon() }))
    await assert.rejects(broken.getDownloadURL({ bucket: 'docs', key: 'a' }))
    await assert.rejects(
      make().signURL({ url, dateLessThan: soon() }),
      /through CloudFront/
    )
  })

  test('refuses a presigned link S3 would not honour', async () => {
    for (const expiresInSeconds of [0, 8 * 24 * 60 * 60]) {
      await assert.rejects(
        make().getDownloadURL({ bucket: 'docs', key: 'a', expiresInSeconds }),
        /between 1 second and 7 days/
      )
    }
  })
})
