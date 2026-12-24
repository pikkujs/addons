import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const ROOT = join(import.meta.dirname, '..')
export const REPOSITORY = 'pikkujs/addons'

export type Manifest = { name: string; version: string; private?: boolean; repository?: { type?: string; url?: string; directory?: string } }

/** The packages a release publishes, by name; `file` is relative to the repository. */
export const publishable = (): { file: string; manifest: Manifest }[] =>
  execFileSync('git', ['ls-files', '--', 'packages/**/package.json'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
    .map((file) => ({ file, manifest: JSON.parse(readFileSync(join(ROOT, file), 'utf8')) as Manifest }))
    .filter(({ manifest }) => manifest.name && !manifest.private)
    .sort((a, b) => a.manifest.name.localeCompare(b.manifest.name))
