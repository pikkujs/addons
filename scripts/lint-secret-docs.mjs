#!/usr/bin/env node
/**
 * Every secret and credential an add-on declares is something a person has to
 * go and get, so each one needs a plain-language `description` and a `docsUrl`
 * saying where to get it. Every variable needs a `description`.
 *
 * Add-ons written before this rule are listed in scripts/secret-docs-baseline.json.
 * That list only shrinks: a new or edited declaration must pass, and a baselined
 * file that now passes must be taken off the list.
 *
 *   node scripts/lint-secret-docs.mjs            check
 *   node scripts/lint-secret-docs.mjs --update   rewrite the baseline from what fails now
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const baselinePath = join(root, 'scripts', 'secret-docs-baseline.json')
const KINDS = { defineSecret: 'secret', defineCredential: 'credential', defineVariable: 'variable' }

const sourceFiles = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.pikku') continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) sourceFiles(path, out)
    else if (/\.ts$/.test(entry) && !/\.(test|d)\.ts$/.test(entry)) out.push(path)
  }
  return out
}

/** The top-level keys of the object literal whose `{` is at `open`, and where it ends. */
const topLevelKeys = (text, open) => {
  const keys = new Set()
  let depth = 0
  let i = open
  for (; i < text.length; i++) {
    const c = text[i]
    if (c === "'" || c === '"' || c === '`') {
      const quote = c
      const start = i
      for (i++; i < text.length && text[i] !== quote; i++) if (text[i] === '\\') i++
      if (depth === 1) {
        const key = text.slice(start + 1, i)
        if (/^\s*:/.test(text.slice(i + 1, i + 8)) && /^\w+$/.test(key)) keys.add(key)
      }
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++
    } else if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i) + 1
    } else if (c === '{' || c === '[' || c === '(') {
      depth++
    } else if (c === '}' || c === ']' || c === ')') {
      depth--
      if (depth === 0) break
    } else if (depth === 1 && /[A-Za-z_]/.test(c) && !/[\w$]/.test(text[i - 1] ?? '')) {
      const word = text.slice(i).match(/^\w+/)[0]
      if (/^\s*:/.test(text.slice(i + word.length, i + word.length + 8))) keys.add(word)
      i += word.length - 1
    }
  }
  return keys
}

const problems = []
for (const file of sourceFiles(join(root, 'packages'))) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/\b(defineSecret|defineCredential|defineVariable)\(\s*\{/g)) {
    const kind = KINDS[match[1]]
    const keys = topLevelKeys(text, match.index + match[0].length - 1)
    const name = text.slice(match.index).match(/name:\s*['"]([^'"]+)['"]/)?.[1] ?? '?'
    const missing = []
    if (!keys.has('description')) missing.push('description')
    const nobodySupplies = keys.has('generate') || keys.has('hostProvided')
    if (kind !== 'variable' && !nobodySupplies && !keys.has('docsUrl')) missing.push('docsUrl')
    if (missing.length) {
      problems.push({ file: relative(root, file), name, kind, missing })
    }
  }
}

const baseline = (() => {
  try {
    return JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    return []
  }
})()

if (process.argv.includes('--update')) {
  const files = [...new Set(problems.map((p) => p.file))].sort()
  writeFileSync(baselinePath, `${JSON.stringify(files, null, 2)}\n`)
  console.log(`baseline: ${files.length} files`)
  process.exit(0)
}

const allowed = new Set(baseline)
const failing = problems.filter((p) => !allowed.has(p.file))
const stale = baseline.filter((file) => !problems.some((p) => p.file === file))
for (const p of failing) {
  console.error(`${p.file}: ${p.kind} '${p.name}' is missing ${p.missing.join(' and ')}`)
}
for (const file of stale) {
  console.error(`${file}: now complete, remove it from scripts/secret-docs-baseline.json (run with --update)`)
}
if (failing.length || stale.length) {
  console.error(
    '\nA secret or credential needs a plain-language description (what it is, e.g. "Stripe API secret key (starts with sk_)") and a docsUrl (where to get it). A variable needs a description.'
  )
  process.exit(1)
}
console.log(`✓ every secret, credential and variable is described (${baseline.length} older files still listed in the baseline)`)
