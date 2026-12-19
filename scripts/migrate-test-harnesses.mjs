#!/usr/bin/env node
/**
 * Codemod: move every addon test harness (packages/<cat>/<name>/test) to the
 * current @pikku/cli layout. Idempotent; prints the harnesses it changed.
 *
 *   - package.json imports: "#pikku/*.js" -> .pikku/*.ts, "#pikku/*" -> .pikku/<leaf>/index.ts
 *   - pikku.config.json: drop srcDirectories, add backends.api when no backends
 *   - tsconfig.json paths: the same two #pikku mappings
 *   - src imports: #pikku/addon/{setup,function,trigger} -> #pikku/{setup,function,trigger}
 *
 * Usage: node scripts/migrate-test-harnesses.mjs [--dry] [harness-dir...]
 * EXCLUDE="packages/a/b packages/c/d" skips those addons.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const explicit = args.filter((a) => !a.startsWith('--'))

const EXCLUDE = (process.env.EXCLUDE ?? '').split(/\s+/).filter(Boolean).map((d) => resolve(ROOT, d, 'test'))

const found = explicit.length
  ? explicit.map((d) => resolve(d))
  : readdirSync(join(ROOT, 'packages')).flatMap((cat) => {
      const catDir = join(ROOT, 'packages', cat)
      if (!statSync(catDir).isDirectory()) return []
      return readdirSync(catDir)
        .map((name) => join(catDir, name, 'test'))
        .filter((d) => existsSync(join(d, 'pikku.config.json')))
    })
const harnesses = found.filter((d) => !EXCLUDE.includes(d))

const IMPORTS = { '#pikku/*.js': './.pikku/*.ts', '#pikku/*': './.pikku/*/index.ts' }
const PATHS = { '#pikku/*.js': ['./.pikku/*.ts'], '#pikku/*': ['./.pikku/*/index.ts', './.pikku/*'] }
const LEAVES = ['setup', 'function', 'trigger']

const editJson = (file, fn) => {
  if (!existsSync(file)) return false
  const raw = readFileSync(file, 'utf8')
  let json
  try {
    json = JSON.parse(raw)
  } catch {
    console.warn(`skip (not plain JSON): ${file}`)
    return false
  }
  fn(json)
  const out = JSON.stringify(json, null, 2) + '\n'
  if (out === raw) return false
  if (!DRY) writeFileSync(file, out)
  return true
}

const sameMapping = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const sourceFiles = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true })
        .map((f) => join(dir, f))
        .filter((f) => /\.(ts|mts)$/.test(f) && !f.includes('node_modules') && !f.includes('.pikku'))
    : []

let changed = 0
for (const dir of harnesses) {
  const edits = []

  if (
    editJson(join(dir, 'package.json'), (pkg) => {
      if (!pkg.imports || sameMapping(pkg.imports, { ...pkg.imports, ...IMPORTS })) return
      const rest = Object.fromEntries(Object.entries(pkg.imports).filter(([k]) => !k.startsWith('#pikku')))
      pkg.imports = { ...IMPORTS, ...rest }
    })
  )
    edits.push('package.json')

  if (
    editJson(join(dir, 'pikku.config.json'), (cfg) => {
      delete cfg.srcDirectories
      delete cfg.outDir
      if (!cfg.backends) cfg.backends = { api: { filter: {} } }
    })
  )
    edits.push('pikku.config.json')

  if (
    editJson(join(dir, 'tsconfig.json'), (ts) => {
      const paths = ts.compilerOptions?.paths
      if (!paths) return
      const rest = Object.fromEntries(Object.entries(paths).filter(([k]) => !k.startsWith('#pikku')))
      ts.compilerOptions.paths = { ...PATHS, ...rest }
    })
  )
    edits.push('tsconfig.json')

  for (const file of [...sourceFiles(join(dir, 'src')), ...sourceFiles(join(dir, 'src-wiring'))]) {
    const raw = readFileSync(file, 'utf8')
    let out = raw
    for (const leaf of LEAVES) out = out.replaceAll(`'#pikku/addon/${leaf}'`, `'#pikku/${leaf}'`)
    if (out !== raw) {
      if (!DRY) writeFileSync(file, out)
      edits.push(file.slice(dir.length + 1))
    }
  }

  if (edits.length) {
    changed++
    console.log(`${dir.slice(ROOT.length + 1)}: ${edits.join(', ')}`)
  }
}
console.log(`${changed} of ${harnesses.length} harness(es) ${DRY ? 'would change' : 'changed'}`)
