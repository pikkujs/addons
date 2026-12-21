/** Generate real host migrations out of tree. No working tree migration or database is touched. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtemp,
  cp,
  readFile,
  writeFile,
  mkdir,
  readdir,
  rm,
  symlink,
} from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import postgres from 'postgres'

const here = dirname(fileURLToPath(import.meta.url))
const modules = join(here, '../../../../node_modules')
const cli = join(modules, '@pikku/cli/dist/bin/pikku.js')
const tables = JSON.parse(
  await readFile(
    new URL(
      import.meta.resolve('@pikku/addon-ai/.pikku/db/pikku-db-meta.gen.json')
    ),
    'utf8'
  )
)
const expected = Object.keys(tables)
  .map((name) => name.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase()))
  .sort()
assert.ok(expected.includes('ai_event') && expected.includes('ai_attempt'))
const url = process.env.PIKKU_AI_TEST_PG
if (url)
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname))
const admin = url ? postgres(url, { max: 1, onnotice: () => {} }) : undefined

async function run(dialect, remote) {
  const cwd = await mkdtemp(join(tmpdir(), 'pikku-ai-schema-'))
  const env = { ...process.env }
  delete env.PIKKU_AI_TEST_PG
  const database = 'verify_ai_' + crypto.randomUUID().replaceAll('-', '')
  let created = false
  const invoke = (...args) =>
    execFileSync(process.execPath, [cli, ...args], {
      env,
      cwd,
      encoding: 'utf8',
      timeout: 120000,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  try {
    if (dialect === 'postgres') {
      const target = new URL(url)
      target.pathname = '/' + database
      await admin`create database ${admin(database)}`
      created = true
      env.PIKKU_AI_TEST_PG = target.href
    }
    await symlink(modules, join(cwd, 'node_modules'), 'dir')
    for (const name of [
      'package.json',
      'tsconfig.json',
      'pikku.config.json',
      'types',
    ]) {
      await cp(join(here, name), join(cwd, name), { recursive: true })
    }
    if (remote) {
      const file = join(cwd, 'package.json')
      const pkg = JSON.parse(await readFile(file, 'utf8'))
      pkg.devDependencies['@pikku/addon-ai'] =
        pkg.dependencies['@pikku/addon-ai']
      delete pkg.dependencies['@pikku/addon-ai']
      await writeFile(file, JSON.stringify(pkg))
    }
    await mkdir(join(cwd, 'src'))
    await mkdir(join(cwd, 'db'))
    await writeFile(
      join(cwd, 'db/tables.ts'),
      "import {defineTables} from '#pikku/db'\nexport const tables=defineTables({fixtureMarker:{columns:{id:{type:'key',primaryKey:true}}}})\n"
    )
    await writeFile(
      join(cwd, 'src/addons.ts'),
      remote
        ? "import {wireRemoteAddon} from '#pikku/addon'\nwireRemoteAddon({name:'ai',package:'@pikku/addon-ai',serverUrl:'http://127.0.0.1:1'})\n"
        : "import {wireAddon} from '#pikku/addon'\nwireAddon({name:'ai',package:'@pikku/addon-ai'})\n"
    )
    await writeFile(
      join(cwd, 'src/config.ts'),
      `
    import {pikkuConfig} from '#pikku/setup'
    export const createConfig=pikkuConfig(async (variables)=>{
      const postgresUrl=variables?.get('PIKKU_AI_TEST_PG')
      return postgresUrl?{postgresUrl}:{sqliteDb:'.pikku-runtime/dev.db'}
    })
   `
    )
    await writeFile(
      join(cwd, 'src/services.ts'),
      `
    import {pikkuServices,pikkuWireServices} from '#pikku/setup'
    export const createSingletonServices=pikkuServices(async(config,services)=>({config,...services}))
    export const createWireServices=pikkuWireServices(async()=>({}))
   `
    )
    invoke('all')
    const generation = invoke('db', 'generate')
    const dir = join(cwd, 'db', dialect)
    const migrationFiles = async () =>
      (
        await readdir(dir).catch((e) => {
          if (e.code === 'ENOENT') return []
          throw e
        })
      )
        .filter((n) => n.endsWith('.sql'))
        .sort()
    const first = await migrationFiles()
    const sql = (
      await Promise.all(first.map((f) => readFile(join(dir, f), 'utf8')))
    ).join('\n')
    assert.match(sql, /fixture_marker/i)
    if (remote) {
      assert.doesNotMatch(sql, /ai_(tenant|attempt|event)/i)
    } else {
      assert.match(sql, /ai_attempt/i, generation)
      invoke('db', 'migrate')
      invoke('db', 'generate')
      assert.deepEqual(await migrationFiles(), first)
      let actual
      if (created) {
        const client = postgres(env.PIKKU_AI_TEST_PG, { max: 1 })
        try {
          actual =
            await client`select tablename as name from pg_tables where schemaname='public'`
        } finally {
          await client.end()
        }
      } else {
        const local = new DatabaseSync(join(cwd, '.pikku-runtime/dev.db'), {
          readOnly: true,
        })
        try {
          actual = local
            .prepare("select name from sqlite_master where type='table'")
            .all()
        } finally {
          local.close()
        }
      }
      assert.deepEqual(
        actual
          .map((r) => r.name)
          .filter((n) => n.startsWith('ai_'))
          .sort(),
        expected
      )
    }
    console.log(
      dialect,
      remote
        ? 'remote consumer excluded gateway tables'
        : expected.length + ' local tables migrated, repeat generation clean'
    )
  } catch (error) {
    const details = String(error.stdout ?? '') + String(error.stderr ?? '')
    if (details)
      console.error(
        details.replace(/postgres(?:ql)?:\/\/\S+/gi, '[redacted]').slice(-2500)
      )
    throw new Error(
      'Failed to verify ' +
        dialect +
        ' migrations' +
        (error.status === undefined ? ' — ' + error.message : '')
    )
  } finally {
    await rm(cwd, { recursive: true, force: true })
    if (created) await admin`drop database ${admin(database)}`
  }
}
try {
  for (const dialect of admin ? ['sqlite', 'postgres'] : ['sqlite']) {
    await run(dialect, false)
    await run(dialect, true)
  }
} finally {
  await admin?.end()
}
