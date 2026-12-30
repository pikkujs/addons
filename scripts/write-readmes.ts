/**
 * Writes the README of every addon that has none, or still has the scaffold's
 * to-do list, from what `pikku all` found in its code. A README somebody wrote
 * is left alone. Build the addons first.
 *
 *   bun scripts/write-readmes.ts           writes them
 *   bun scripts/write-readmes.ts --check   fails when there is one to write
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Glob } from 'bun'

type Described = { displayName?: string; description?: string; docsUrl?: string }
type FunctionMeta = Described & { functionType?: string }
type Meta<T> = Record<string, T>

const ROOT = join(import.meta.dir, '..')
const SCAFFOLD = /Update secret schema with required fields|Implement API service methods/
const FOLD_ABOVE = 40

const read = <T>(path: string): T | undefined =>
  existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : undefined

const sentence = (text = '') => {
  const line = text.replace(/\s+/g, ' ').trim()
  return !line || /[.!?]$/.test(line) ? line : `${line}.`
}

const item = (id: string, { description, displayName, docsUrl }: Described) => {
  const about = sentence(description || displayName)
  const link = docsUrl ? ` [Where to get it](${docsUrl}).` : ''
  return `- \`${id}\`${about || link ? ' —' : ''}${about ? ` ${about}` : ''}${link}`
}

const section = (title: string, intro: string, items: string[]) =>
  items.length ? [`## ${title}`, ...(intro ? [intro] : []), items.join('\n')] : []

const write = (dir: string): string => {
  const pkg = read<{ name: string }>(join(dir, 'package.json'))!
  const config = read<{ addon?: Described }>(join(dir, 'pikku.config.json'))
  const meta = <T>(path: string) =>
    Object.entries(read<Meta<T>>(join(dir, '.pikku/addon', path)) ?? {})

  const functions = meta<FunctionMeta>(
    'function/pikku-functions-meta-verbose.gen.json'
  )
    .filter(([, f]) => f.functionType === 'user')
    .map(([id, f]) => item(id, { description: f.description }))
    .sort()
  if (!functions.length) throw new Error(`${pkg.name}: not built, or no functions`)
  const list = functions.join('\n')

  const secrets = meta<Described & { secretId?: string }>(
    'secrets/pikku-secrets-meta.gen.json'
  ).map(([id, s]) => item(s.secretId ?? id, s))
  const variables = meta<Described & { variableId?: string }>(
    'variables/pikku-variables-meta.gen.json'
  ).map(([id, v]) => item(v.variableId ?? id, v))
  const credentials = meta<Described & { type?: string }>(
    'credentials/pikku-credentials-meta.gen.json'
  )
  const perUser = credentials.filter(([, c]) => c.type === 'wire')
  const shared = credentials.filter(([, c]) => c.type !== 'wire')
  const name = pkg.name.replace('@pikku/addon-', '')

  return (
    [
      `# ${pkg.name}`,
      sentence(config?.addon?.description),
      '## Use it',
      '```bash\nbun add ' + pkg.name + '\n```',
      "```ts\nimport { wireAddon } from '#pikku/addon'\n\nwireAddon({ name: '" +
        name +
        "', package: '" +
        pkg.name +
        "' })\n```",
      ...section('Secrets', '', secrets),
      ...section('Variables', '', variables),
      ...section(
        'Credentials',
        'Each user connects their own.',
        perUser.map(([id, c]) => item(id, c))
      ),
      ...section(
        perUser.length ? 'Shared credentials' : 'Credentials',
        'Connected once for the whole app.',
        shared.map(([id, c]) => item(id, c))
      ),
      '## Functions',
      functions.length > FOLD_ABOVE
        ? `<details>\n<summary>All ${functions.length} functions</summary>\n\n${list}\n\n</details>`
        : list,
    ]
      .filter(Boolean)
      .join('\n\n') + '\n'
  )
}

const todo = [...new Glob('packages/*/*/pikku.config.json').scanSync(ROOT)]
  .map((file) => join(ROOT, file, '..'))
  .filter((dir) => {
    const readme = join(dir, 'README.md')
    return !existsSync(readme) || SCAFFOLD.test(readFileSync(readme, 'utf8'))
  })
  .sort()

if (process.argv.includes('--check')) {
  if (todo.length) {
    console.error(`No README of their own:\n${todo.map((d) => `  ${d}`).join('\n')}`)
    process.exit(1)
  }
} else {
  for (const dir of todo) writeFileSync(join(dir, 'README.md'), write(dir))
  console.log(`Wrote ${todo.length} READMEs`)
}
