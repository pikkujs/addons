import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestContext } from 'node:test'
import { applyPikkuSchemas } from '@pikku/kysely'
import { createNodeSqliteKysely } from '@pikku/kysely-node-sqlite'
import { CamelCasePlugin, Kysely, sql } from 'kysely'
import postgres from 'postgres'
import { PostgresJSDialect } from 'kysely-postgres-js'
import { fixtureCatalog, type ModelRoute, type Evidence } from '@pikku/addon-ai'
import {
  createGateway,
  type GatewayTables,
  type Gateway,
} from '@pikku/addon-ai/database'

export const targets = process.env.PIKKU_AI_TEST_PG
  ? (['sqlite', 'postgres'] as const)
  : (['sqlite'] as const)
export const target = { provider: 'fixture.chat', upstreamModel: 'sample' }
export const request = {
  ...target,
  model: 'test/sample',
  stream: false,
  tools: false,
  structuredOutput: false,
}
export const route: ModelRoute = {
  ...target,
  id: request.model,
  mode: 'metered',
  enabled: true,
  credentialRef: 'primary',
  payer: 'byok',
  capabilities: ['chat', 'stream'],
  cache: 'read-write',
  maxInputTokens: 100,
  maxOutputTokens: 12,
  timeoutMs: 10000,
}
export const terminal: Evidence = {
  outcome: 'completed',
  dispatched: true,
  usage: {
    inputTokens: 100,
    cacheReadTokens: 60,
    cacheWriteTokens: 10,
    outputTokens: 12,
    reasoningTokens: 4,
  },
}
export const installation = { installationId: 'test', writerId: 'primary' }

export type SharedDatabase =
  | { dialect: 'sqlite'; filename: string }
  | { dialect: 'postgres'; schema: string }
export async function openFixture(info: SharedDatabase) {
  if (info.dialect === 'sqlite') {
    const db = createNodeSqliteKysely<GatewayTables>({
      filename: info.filename,
    })
    await sql`pragma busy_timeout=10000`.execute(db)
    if (info.filename !== ':memory:')
      await sql`pragma journal_mode=wal`.execute(db)
    return db
  }
  const url = process.env.PIKKU_AI_TEST_PG!
  if (
    !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname) ||
    !/^gateway_[0-9a-f]{32}$/.test(info.schema)
  )
    throw new Error('Tests require loopback and an isolated schema')
  const client = postgres(url, {
    max: 8,
    connection: { search_path: info.schema },
  })
  return new Kysely<GatewayTables>({
    dialect: new PostgresJSDialect({ postgres: client }),
    plugins: [new CamelCasePlugin()],
  })
}

export async function database(
  t: TestContext,
  dialect: 'sqlite' | 'postgres',
  shared = false
) {
  let info: SharedDatabase
  let db: Kysely<GatewayTables>
  // Schema introspection enumerates namespaces. Never drop one while another
  // fixture is resolving metadata. The workers under test take no such lock.
  let published = async () => {}
  if (dialect === 'postgres') {
    // Use a private, disposable schema. Never read a host's default DATABASE_URL.
    const url = process.env.PIKKU_AI_TEST_PG!
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname))
      throw new Error('Tests require loopback')
    const schema = 'gateway_' + crypto.randomUUID().replaceAll('-', '')
    const admin = postgres(url, { max: 1, onnotice: () => {} })
    await admin`select pg_advisory_lock(813, 1)`
    published = async () => {
      await admin`select pg_advisory_unlock(813, 1)`
    }
    await admin`create schema ${admin(schema)}`
    info = { dialect, schema }
    db = await openFixture(info)
    t.after(async () => {
      try {
        await db.destroy()
        await admin`select pg_advisory_lock(813, 1)`
        await admin`drop schema ${admin(schema)} cascade`
      } finally {
        await admin.end()
      }
    })
  } else {
    const dir = shared
      ? await mkdtemp(join(tmpdir(), 'pikku-ai-replicas-'))
      : undefined
    info = { dialect, filename: dir ? join(dir, 'ai.db') : ':memory:' }
    db = await openFixture(info)
    t.after(async () => {
      await db.destroy()
      if (dir) await rm(dir, { recursive: true, force: true })
    })
  }
  const tables = JSON.parse(
    await readFile(
      new URL(
        import.meta.resolve('@pikku/addon-ai/.pikku/db/pikku-db-meta.gen.json')
      ),
      'utf8'
    )
  )
  try {
    await applyPikkuSchemas(db, [{ name: 'ai', tables }])
  } finally {
    await published()
  }
  const gateway = createGateway(db, installation)
  return { db, gateway, info }
}

export async function configure(
  gateway: Gateway,
  tenantId = 'a',
  subjectId = 'owner'
) {
  const { token } = await gateway.bootstrap({ tenantId, subjectId })
  const account = await gateway.connect(token)
  await account.importPrices({
    idempotencyKey: 'prices',
    snapshot: fixtureCatalog,
  })
  await account.activatePrices({
    idempotencyKey: 'activate',
    version: fixtureCatalog.version,
    expectedVersion: null,
  })
  await account.putRoute({
    idempotencyKey: 'route',
    route,
    expectedRevision: 0,
  })
  return { token, account }
}
