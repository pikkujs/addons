/**
 * Lets this repository's release job publish its packages to npm without a token (npm "trusted publishing").
 * npm keeps that per package, so this sets it for each one.
 *
 * Run it by hand in a real terminal, logged in to npm (`npm login`) with 2FA: npm asks for approval in the browser, and
 * again whenever its 5 minutes are over (tick "skip for the next 5 minutes"). It cannot run in CI.
 *
 *   bun scripts/npm-trust-publishers.ts --dry-run      # say what would be done; needs no login
 *   bun scripts/npm-trust-publishers.ts                # do it
 *   bun scripts/npm-trust-publishers.ts --create-new   # and first put a 0.0.0 on npm for packages npm does not know
 *   bun scripts/npm-trust-publishers.ts --from=<name>  # go on where it stopped
 *   bun scripts/npm-trust-publishers.ts --only=<name>,<name>
 *
 * It only touches packages whose version here is not on npm yet, the ones the next release publishes: npm drops a new
 * entry that is not used within 2 days. So run it shortly before that release. For an entry that did expire, first
 * `npm trust list <name>` and `npm trust revoke <name> --id <id>`.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { publishable, REPOSITORY, ROOT } from './publishable-packages.ts'

/** The file whose job runs `changeset publish`. npm compares the name: rename it and every package needs a new entry. */
const WORKFLOW = 'main.yml'
/** npm's advice against being rate limited. */
const PAUSE_MS = 2000

const value = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const has = (name: string) => process.argv.includes(`--${name}`)
const only = value('only')?.split(',').filter(Boolean)
const from = value('from')
const dryRun = has('dry-run')

const stop = (message: string): never => {
  console.error(message)
  process.exit(1)
}

const all = publishable()
const unknown = [...(only ?? []), ...(from ? [from] : [])].filter((name) => !all.some((p) => p.manifest.name === name))
if (unknown.length) stop(`Not published from here: ${unknown.join(', ')}`)

/** What npm has: null for a package it does not know. */
const versionsOnNpm = async (name: string): Promise<string[] | null> => {
  const res = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}`, { headers: { accept: 'application/vnd.npm.install-v1+json' } })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`npm answered ${res.status} for ${name}`)
  return Object.keys(((await res.json()) as { versions: Record<string, unknown> }).versions)
}

/** `unknown`: npm does not have it. `isNew`: that, or it has only the empty version made here. */
const EMPTY = '0.0.0'
const waiting: { name: string; isNew: boolean; unknown: boolean }[] = []
const queue = all.filter(({ manifest }) => !only || only.includes(manifest.name))
await Promise.all(
  Array.from({ length: 12 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { name, version } = next.manifest
      const versions = await versionsOnNpm(name)
      if (!versions?.includes(version)) waiting.push({ name, unknown: !versions, isNew: !versions || versions.every((v) => v === EMPTY) })
    }
  })
)
// The new ones last: npm can take a while to show them, and the others need not wait for that.
waiting.sort((a, b) => Number(a.isNew) - Number(b.isNew) || a.name.localeCompare(b.name))
const start = from ? waiting.findIndex((p) => p.name === from) : 0
if (start < 0) stop(`${from} is on npm at this version already: nothing to do for it`)
const todo = waiting.slice(start)
const created = todo.filter((p) => p.unknown).map((p) => p.name)

console.log(`${todo.length} packages the next release publishes, to be trusted from ${REPOSITORY}, ${WORKFLOW}`)
if (created.length) console.log(`New to npm: ${created.join(', ')}`)
if (dryRun) {
  if (created.length) console.log('\n--create-new publishes an empty 0.0.0 of the new ones, because npm only trusts packages it knows.')
  process.exit(0)
}
if (!process.stdin.isTTY || !process.stdout.isTTY) stop('Run this in a real terminal: npm asks for approval in the browser.')
if (created.length && !has('create-new')) stop('npm only trusts packages it knows. Run again with --create-new to publish an empty 0.0.0 of the new ones first.')

/** npm asks for approval by itself as long as it has the terminal; only what it says of errors is read too. */
const npm = (args: string[], cwd = ROOT) => {
  const run = spawnSync('npm', args, { cwd, stdio: ['inherit', 'inherit', 'pipe'], encoding: 'utf8' })
  process.stderr.write(run.stderr ?? '')
  return { ok: run.status === 0, said: run.stderr ?? '' }
}

if (!npm(['whoami']).ok) stop('Log in first: npm login')

/** Puts an empty version of a package npm does not have on npm, and waits until npm shows it. */
const create = async (name: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'npm-new-'))
  try {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version: EMPTY, description: 'Empty: the first release follows', license: 'MIT' }))
    writeFileSync(join(dir, 'README.md'), `# ${name}\n\nEmpty. The first release follows from https://github.com/${REPOSITORY}.\n`)
    const { ok, said } = npm(['publish', '--access', 'public'], dir)
    // npm got it in an attempt before this one and does not show it yet.
    if (!ok && !/previously (staged|published) version/.test(said)) return false
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  console.log(`Waiting for npm to show ${name}`)
  for (let i = 0; i < 24; i++) {
    if (await versionsOnNpm(name)) return true
    await new Promise((done) => setTimeout(done, 5000))
  }
  return false
}

const missing: string[] = []
let already = 0
for (const [i, { name, unknown }] of todo.entries()) {
  console.log(`\n[${i + 1}/${todo.length}] ${name}`)
  if (unknown && !(await create(name))) {
    missing.push(name)
    continue
  }
  const { ok, said } = npm(['trust', 'github', name, '--file', WORKFLOW, '--repo', REPOSITORY, '--allow-publish', '--yes'])
  if (!ok) {
    // npm keeps one entry per package and refuses a second.
    if (!/E409|already (exists|configured|has)/i.test(said)) stop(`\nStopped at ${name}. Go on with: bun scripts/npm-trust-publishers.ts --from=${name}`)
    already++
  }
  await new Promise((done) => setTimeout(done, PAUSE_MS))
}
console.log(`\n${todo.length - already - missing.length} packages trusted${already ? `, ${already} had an entry already` : ''}. Release them within 2 days.`)
if (missing.length) stop(`\nnpm does not show these yet: ${missing.join(', ')}. Do not release before they are done; try again in a while with:\n  bun scripts/npm-trust-publishers.ts --create-new --only=${missing.join(',')}`)
