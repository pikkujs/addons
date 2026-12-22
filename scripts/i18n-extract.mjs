#!/usr/bin/env node
// Extract every translatable English string of each addon into
// .i18n-work/<cat>__<name>.en.json, shaped like an i18n catalog.
//
// Usage: node scripts/i18n-extract.mjs [packages/<cat>/<name>...]
// Reads each addon's generated meta (.pikku/addon), so run `pikku all` first.
import { existsSync, readdirSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(join(root, 'package.json'))
const { META_TRANSLATABLE_PROPERTIES } = await import(
  require.resolve('@pikku/core/internal/i18n')
)
const { LocalMetaService } = await import(
  require.resolve('@pikku/core/services/local-meta')
)

const workDir = join(root, '.i18n-work')
const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const hasText = (v) => typeof v === 'string' && v.trim() !== ''

const readJson = async (path) => {
  try {
    return JSON.parse(await readFile(path, 'utf-8'))
  } catch {
    return undefined
  }
}

const readMetaFile = async (dir, baseName) => {
  for (const suffix of ['-verbose.gen.json', '.gen.json']) {
    const parsed = await readJson(join(dir, `${baseName}${suffix}`))
    if (parsed && typeof parsed === 'object') return parsed
  }
  return undefined
}

const readEnglishMeta = async (metaDir) => {
  const meta = new LocalMetaService(metaDir)
  const [fn, trigger, messaging, workflow, secret, variable, credential, scope, role, flag, keypair, addonConsole] =
    await Promise.all([
      meta.getFunctionsMeta(),
      meta.getTriggerMeta(),
      meta.getMessagingMeta(),
      meta.getWorkflowMeta(),
      meta.getSecretsMeta(),
      meta.getVariablesMeta(),
      meta.getCredentialsMeta(),
      meta.getScopesMeta(),
      meta.getSystemRolesMeta(),
      meta.getFeatureFlagsMeta(),
      readMetaFile(join(metaDir, 'keypairs'), 'pikku-keypairs-meta'),
      readMetaFile(join(metaDir, 'console'), 'pikku-addon-meta'),
    ])
  return {
    function: fn, trigger, messaging, workflow, secret, variable, credential,
    scope, role, flag, keypair: keypair ?? {}, node: addonConsole?.nodes ?? {},
  }
}

const isTranslatableNode = (node) =>
  isRecord(node) &&
  node.flow === undefined &&
  (typeof node.stepName === 'string' ||
    typeof node.func === 'string' ||
    typeof node.rpcName === 'string')

const nodeEnglish = (nodeId, node) =>
  typeof node.displayName === 'string'
    ? node.displayName
    : typeof node.stepName === 'string'
      ? node.stepName
      : nodeId

const extractEntry = (spec, entry) => {
  const out = {}
  for (const property of spec.properties) {
    if (hasText(entry[property])) out[property] = entry[property]
  }
  if (spec.children && isRecord(entry[spec.children])) {
    const children = {}
    for (const [id, child] of Object.entries(entry[spec.children])) {
      if (!isRecord(child)) continue
      const extracted = extractEntry(spec, child)
      if (Object.keys(extracted).length) children[id] = extracted
    }
    if (Object.keys(children).length) out[spec.children] = children
  }
  if (spec.nodes && isRecord(entry.nodes)) {
    const nodes = {}
    for (const [id, node] of Object.entries(entry.nodes)) {
      if (!isTranslatableNode(node)) continue
      const text = nodeEnglish(id, node)
      if (hasText(text)) nodes[id] = text
    }
    if (Object.keys(nodes).length) out.node = nodes
  }
  return out
}

export const extractCatalog = (english) => {
  const catalog = {}
  for (const [kind, spec] of Object.entries(META_TRANSLATABLE_PROPERTIES)) {
    const entries = english[kind]
    if (!isRecord(entries)) continue
    const branch = {}
    for (const [id, entry] of Object.entries(entries)) {
      if (!isRecord(entry)) continue
      const extracted = extractEntry(spec, entry)
      if (Object.keys(extracted).length) branch[id] = extracted
    }
    if (Object.keys(branch).length) catalog[kind] = branch
  }
  return catalog
}

export const leavesOf = (tree, path = []) =>
  Object.entries(tree).flatMap(([key, value]) =>
    isRecord(value)
      ? leavesOf(value, [...path, key])
      : [{ path: [...path, key].join('.'), text: value }]
  )

const allAddons = () => {
  const dirs = []
  for (const cat of readdirSync(join(root, 'packages'), { withFileTypes: true })) {
    if (!cat.isDirectory()) continue
    for (const name of readdirSync(join(root, 'packages', cat.name), { withFileTypes: true })) {
      if (name.isDirectory() && existsSync(join(root, 'packages', cat.name, name.name, 'pikku.config.json'))) {
        dirs.push(`packages/${cat.name}/${name.name}`)
      }
    }
  }
  return dirs.sort()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).map((a) => a.replace(/\/$/, ''))
  const addons = args.length ? args : allAddons()
  await mkdir(workDir, { recursive: true })
  const rows = []
  const missing = []
  for (const dir of addons) {
    const metaDir = join(root, dir, '.pikku', 'addon')
    if (!existsSync(metaDir)) {
      missing.push(dir)
      continue
    }
    const catalog = extractCatalog(await readEnglishMeta(metaDir))
    const leaves = leavesOf(catalog)
    const [, cat, name] = dir.split('/')
    await writeFile(join(workDir, `${cat}__${name}.en.json`), JSON.stringify(catalog, null, 2) + '\n')
    rows.push({ dir, strings: leaves.length, chars: leaves.reduce((n, l) => n + l.text.length, 0) })
  }
  for (const r of rows) console.log(`${r.dir}\t${r.strings} strings\t${r.chars} chars`)
  const strings = rows.reduce((n, r) => n + r.strings, 0)
  const chars = rows.reduce((n, r) => n + r.chars, 0)
  console.log(`\n${rows.length} addons, ${strings} strings, ${chars} characters`)
  const empty = rows.filter((r) => r.strings === 0).map((r) => r.dir)
  if (empty.length) console.log(`${empty.length} addons with no text: ${empty.join(', ')}`)
  if (missing.length) {
    console.error(`No .pikku/addon (run pikku all): ${missing.join(', ')}`)
    process.exitCode = 1
  }
}
