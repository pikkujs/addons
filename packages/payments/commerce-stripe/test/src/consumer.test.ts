import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const monorepoModules = join(here, '../../../../../node_modules')
const pikkuBin = join(
  dirname(createRequire(import.meta.url).resolve('@pikku/cli/package.json')),
  'dist/bin/pikku.js'
)

const tables = [
  'payment_cart',
  'payment_cart_item',
  'payment_customer',
  'payment_order',
  'payment_order_item',
  'payment_product',
  'payment_refund',
  'payment_shipping_rate',
  'payment_variant',
  'payment_webhook_event',
]

/**
 * A project that wires this addon under `name`, the way a consumer does, so the
 * real `pikku db` commands read the declaration the addon published. Needs the
 * addon built (`bun run build`): a consumer resolves
 * `.pikku/db/pikku-db-meta.gen.json` through the package name.
 */
const app = (name: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'commerce-stripe-app-'))
  const files: Record<string, string> = {
    'package.json': JSON.stringify({
      name: 'commerce-stripe-consumer',
      type: 'module',
      private: true,
      imports: { '#pikku/*.js': './.pikku/*.ts', '#pikku/*': './.pikku/*/index.ts' },
    }),
    'pikku.config.json': JSON.stringify({
      srcDirectories: ['./src', './types'],
      tsconfig: './tsconfig.json',
      backends: { api: { filter: {} } },
    }),
    'tsconfig.json': JSON.stringify({
      compilerOptions: {
        noEmit: true,
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        skipLibCheck: true,
        strict: true,
      },
      include: ['src/', '.pikku/*', 'types/'],
    }),
    // The CLI reads the dialect from the services, as it does in a real app.
    'src/config.ts': `import { pikkuConfig } from '#pikku/setup'
export const createConfig = pikkuConfig(async () => ({ sqliteDb: '.pikku-runtime/dev.db' }))
`,
    'src/services.ts': `import { pikkuServices, pikkuWireServices } from '#pikku/setup'
import Database from 'better-sqlite3'
import { Kysely, SqliteDialect } from 'kysely'
import '../.pikku/pikku-bootstrap.gen.js'
export const createSingletonServices = pikkuServices(async (config) => ({
  kysely: new Kysely<any>({ dialect: new SqliteDialect({ database: new Database(config.sqliteDb!) }) }),
}))
export const createWireServices = pikkuWireServices(async () => ({}) as any)
`,
    'src/wiring.ts': `import { wireAddon } from '#pikku/addon'\nwireAddon({ name: '${name}', package: '@pikku/addon-commerce-stripe' })\n`,
    'types/application-types.d.ts': `import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { Kysely } from 'kysely'
import type { KyselyPikkuDB } from '@pikku/kysely'
export interface Config extends CoreConfig { sqliteDb?: string }
export interface SingletonServices extends CoreSingletonServices<Config> { kysely: Kysely<KyselyPikkuDB> }
export interface Services extends CoreServices<SingletonServices> {}
export interface UserSession extends CoreUserSession {}
`,
  }
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true })
    writeFileSync(join(dir, file), content)
  }
  symlinkSync(monorepoModules, join(dir, 'node_modules'))
  return dir
}

const pikku = (dir: string, ...args: string[]) => {
  const result = spawnSync('node', [pikkuBin, ...args], {
    cwd: dir,
    encoding: 'utf8',
    // The addons monorepo holds an older core for another package; a consumer
    // installs one.
    env: { ...process.env, PIKKU_ALLOW_DUPLICATE_CORE: '1' },
  })
  return { status: result.status, output: `${result.stdout}${result.stderr}` }
}

test('wired as payment, an app creates, migrates and checks all ten tables from the declaration', () => {
  const dir = app('payment')
  try {
    const all = pikku(dir, 'all')
    assert.equal(all.status, 0, all.output)
    const generate = pikku(dir, 'db', 'generate')
    assert.equal(generate.status, 0, generate.output)
    const file = readdirSync(join(dir, 'db/sqlite')).find((f) => f.endsWith('-app-tables.sql'))!
    const sql = readFileSync(join(dir, 'db/sqlite', file), 'utf8')
    const created = [...sql.matchAll(/create table "(payment_\w+)"/g)].map((m) => m[1]).sort()
    assert.deepEqual(created, tables)
    const migrate = pikku(dir, 'db', 'migrate')
    assert.equal(migrate.status, 0, migrate.output)
    const check = pikku(dir, 'db', 'check')
    assert.equal(check.status, 0, check.output)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('wired under another name, the CLI refuses the tables for lacking its prefix', () => {
  const dir = app('shop')
  try {
    assert.equal(pikku(dir, 'all').status, 0)
    const generate = pikku(dir, 'db', 'generate')
    assert.notEqual(generate.status, 0)
    assert.match(generate.output, /declares tables without its prefix 'shop_'/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
