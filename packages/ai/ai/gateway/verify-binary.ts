import { verifyListeners } from './test/listeners.js'
import { mkdtemp, cp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Database } from 'bun:sqlite'
import assert from 'node:assert/strict'
import { route, chat } from './test/data.js'
import { provider } from './test/provider.js'
import { fixtureCatalog } from '@pikku/addon-ai'
import { openStore } from './src/store.js'
import { createApplication, inference as handle } from './test/application.js'
const binary = resolve(process.argv[2] ?? 'dist/pikku-gateway')
const tmp = await mkdtemp(join(tmpdir(), 'gateway-check-'))
const dir = join(tmp, 'live'),
  backup = join(tmp, 'backup')
await mkdir(dir, { mode: 0o700 })
const config = {
  installationId: 'test',
  writerId: 'embedded',
  bindings: [
    {
      tenantId: 'a',
      route,
      apiKeyEnv: 'FIXTURE_KEY',
      baseURL: 'https://fixture.invalid/v1',
    },
  ],
  webhooks: [
    {
      tenantId: 'a',
      id: 'example',
      reference: 'finance',
      url: 'https://receiver.invalid/',
      secretEnv: 'FIXTURE_SIGNING',
    },
  ],
}
async function save(writerId: string) {
  await writeFile(
    join(dir, 'gateway.json'),
    JSON.stringify({ ...config, writerId })
  )
}
async function run(command: string, input?: unknown, fail = false, root = dir) {
  const args = command.split(' ')
  const result = Bun.spawnSync(
    [
      binary,
      args[0],
      root,
      ...(['init', 'check'].includes(args[0]) ? [] : ['a']),
      ...args.slice(1),
    ],
    {
      env: { PATH: process.env.PATH, FIXTURE_KEY: 'fixture' },
      cwd: tmp,
      stdin: Buffer.from(JSON.stringify(input ?? {})),
      stdout: 'pipe',
      stderr: 'pipe',
    }
  )
  if (fail) {
    assert.notEqual(result.exitCode, 0)
    assert(result.stderr.toString().includes('writer_fenced'))
    return
  }
  assert.equal(result.exitCode, 0, command + ' ' + result.stderr.toString())
  return JSON.parse(result.stdout.toString())
}
try {
  await save('embedded')
  await run('init')
  const owner = await run('bootstrap')
  assert.deepEqual(await run('bootstrap'), owner)
  await run('rpc importPrices', {
    snapshot: fixtureCatalog,
    idempotencyKey: 'prices',
  })
  await run('rpc activatePrices', {
    version: fixtureCatalog.version,
    expectedVersion: null,
    idempotencyKey: 'activate',
  })
  await run('rpc putRoute', {
    route,
    idempotencyKey: 'route',
    expectedRevision: 0,
  })
  const key = await run('rpc createKey', {
    idempotencyKey: 'key',
    subjects: ['user'],
    externalId: 'client',
    scopes: ['gateway:inference:invoke', 'gateway:models:read'],
    allowModels: null,
  })
  assert(key.secret)
  if (process.env.PIKKU_AI_TEST_LOOPBACK === '1') {
    const observer = await run('rpc createKey', {
      idempotencyKey: 'observer',
      subjects: ['observer'],
      externalId: 'observer',
      authority: 'tenant',
      scopes: ['gateway:models:read'],
      allowModels: null,
    })
    await verifyListeners(binary, dir, config, key.secret, observer.secret)
    await save('embedded')
  }
  const filename = join(dir, 'gateway.db')
  const db = await openStore({
    filename,
    installationId: 'test',
    writerId: 'embedded',
  })
  try {
    await createApplication(
      db.gateway,
      () => ({ baseURL: 'https://fixture.invalid/v1' }),
      provider
    )
    const result = await handle(
      new Request('http://localhost/v1/chat/completions', {
        method: 'POST',
        headers: {
          authorization: 'Bearer ' + key.secret,
          'content-type': 'application/json',
        },
        body: JSON.stringify(chat),
      })
    )
    assert.equal(result.status, 200)
  } finally {
    await db.db.destroy()
  }
  const feed = await run('rpc listUsageEvents')
  assert.equal(feed.items[0].providerCostMicros, 170)
  const expected = await run('checkpoint')
  assert.equal(expected.through, 1)
  // Quiesced local snapshot. Include the owner vault. Never serve a backup.
  const sqlite = new Database(filename)
  try {
    sqlite.exec('pragma wal_checkpoint(truncate)')
  } finally {
    sqlite.close()
  }
  await cp(dir, backup, { recursive: true })
  assert.deepEqual(await run('checkpoint', {}, false, backup), expected)
  assert.deepEqual(
    (await run('rpc listUsageEvents', {}, false, backup)).items,
    feed.items
  )
  const next = await run('transfer', {
    expected,
    nextWriterId: 'remote',
    idempotencyKey: 'move',
    reason: 'Verify extraction',
  })
  await run('checkpoint', {}, true)
  await save('remote')
  assert.deepEqual(await run('checkpoint'), next)
  assert.deepEqual((await run('rpc listUsageEvents')).items, feed.items)
  const restored = await run('transfer', {
    expected: next,
    nextWriterId: 'embedded-2',
    idempotencyKey: 'return',
    reason: 'Verify rollback',
  })
  await run('checkpoint', {}, true)
  await save('embedded-2')
  assert.deepEqual(await run('checkpoint'), restored)
  assert.equal((await run('maintain')).health.position, 1)
  assert.deepEqual(
    (await run('rpc listUsageEvents', { after: feed.nextCursor })).items,
    []
  )
  console.log(
    'Verified binary initialization, restart, RPC, restored snapshot, handoff and rollback'
  )
} finally {
  await rm(tmp, { recursive: true, force: true })
}
