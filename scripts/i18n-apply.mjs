#!/usr/bin/env node
// Write translated catalogs into the addons.
//
// Usage: node scripts/i18n-apply.mjs <locale> [<cat>__<name>...]
// Reads .i18n-work/<cat>__<name>.<locale>.json (same shape as the .en.json),
// refuses any file whose paths or {placeholders} differ from the English, then
// writes packages/<cat>/<name>/i18n/<locale>.json and <locale>.lock.json and
// adds "i18n" to the addon's package.json "files" if missing.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(join(root, 'package.json'))
const { canonicalLocale, placeholdersOf } = await import(
  require.resolve('@pikku/core/internal/i18n')
)
const workDir = join(root, '.i18n-work')

const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const englishHash = (text) =>
  createHash('sha256').update(text).digest('hex').slice(0, 12)

const flatten = (tree, path = [], out = {}) => {
  for (const [key, value] of Object.entries(tree)) {
    if (isRecord(value)) flatten(value, [...path, key], out)
    else out[[...path, key].join('\u0000')] = value
  }
  return out
}

const compare = (english, translated) => {
  const problems = []
  const en = flatten(english)
  const tr = flatten(translated)
  const show = (key) => key.split('\u0000').join('.')
  for (const key of Object.keys(en)) {
    if (!(key in tr)) problems.push(`missing path ${show(key)}`)
  }
  for (const key of Object.keys(tr)) {
    if (!(key in en)) problems.push(`extra path ${show(key)}`)
  }
  for (const [key, text] of Object.entries(tr)) {
    if (!(key in en)) continue
    if (typeof text !== 'string' || text.trim() === '') {
      problems.push(`${show(key)} is not a non-empty string`)
      continue
    }
    const a = placeholdersOf(en[key]).join(',')
    const b = placeholdersOf(text).join(',')
    if (a !== b) {
      problems.push(`${show(key)} placeholders {${b}} differ from English {${a}}`)
    }
  }
  return problems
}

const readJson = async (path) => JSON.parse(await readFile(path, 'utf-8'))

const [localeArg, ...names] = process.argv.slice(2)
const locale = canonicalLocale(localeArg ?? '')
if (!locale || locale !== localeArg) {
  console.error('usage: i18n-apply.mjs <locale, e.g. de or de-AT> [<cat>__<name>...]')
  process.exit(2)
}

const suffix = `.${locale}.json`
const keys = names.length
  ? names
  : readdirSync(workDir)
      .filter((f) => f.endsWith(suffix) && !f.endsWith('.en.json'))
      .map((f) => f.slice(0, -suffix.length))
      .sort()

let applied = 0
const refused = []
for (const key of keys) {
  const [cat, name] = key.split('__')
  const addonDir = join(root, 'packages', cat ?? '', name ?? '')
  if (!cat || !name || !existsSync(join(addonDir, 'package.json'))) {
    refused.push(`${key}: no such addon`)
    continue
  }
  let english, translated
  try {
    english = await readJson(join(workDir, `${key}.en.json`))
    translated = await readJson(join(workDir, `${key}${suffix}`))
  } catch (error) {
    refused.push(`${key}: ${error.message}`)
    continue
  }
  const problems = isRecord(translated)
    ? compare(english, translated)
    : ['not a JSON object']
  if (problems.length) {
    refused.push(
      `${key}: ${problems.length} problem(s)\n    ${problems.slice(0, 10).join('\n    ')}`
    )
    continue
  }

  const i18nDir = join(addonDir, 'i18n')
  await mkdir(i18nDir, { recursive: true })
  await writeFile(join(i18nDir, `${locale}.json`), JSON.stringify(translated, null, 2) + '\n')
  const en = flatten(english)
  const lock = {}
  for (const [path, text] of Object.entries(en)) {
    lock[path.split('\u0000').join('.')] = { en: englishHash(text), by: 'machine' }
  }
  await writeFile(join(i18nDir, `${locale}.lock.json`), JSON.stringify(lock, null, 2) + '\n')

  const pkgPath = join(addonDir, 'package.json')
  const raw = await readFile(pkgPath, 'utf-8')
  const pkg = JSON.parse(raw)
  const listed = Array.isArray(pkg.files) ? pkg.files : []
  if (!listed.some((f) => f.replace(/^\.\//, '').split('/')[0] === 'i18n')) {
    pkg.files = [...listed, 'i18n']
    const indent = /^\{\n( +)"/.exec(raw)?.[1].length ?? 2
    await writeFile(pkgPath, JSON.stringify(pkg, null, indent) + (raw.endsWith('\n') ? '\n' : ''))
  }
  applied++
}

console.log(`${applied} addon(s) written for ${locale}`)
if (refused.length) {
  console.error(`${refused.length} refused:\n  ${refused.join('\n  ')}`)
  process.exit(1)
}
