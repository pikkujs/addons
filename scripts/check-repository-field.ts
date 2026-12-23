/**
 * Every published package must name this repository and its own folder in `repository`. npm signs what a trusted
 * publisher publishes and refuses a package whose `repository.url` is not the repository that signed it (E422), and a
 * refused package can keep the ones behind it from being published. So this fails before anything is sent.
 *
 *   bun scripts/check-repository-field.ts          # check
 *   bun scripts/check-repository-field.ts --fix    # write the field where it is missing
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { publishable, REPOSITORY, ROOT } from './publishable-packages.ts'

const URL = `git+https://github.com/${REPOSITORY}.git`
const fix = process.argv.includes('--fix')
const problems: string[] = []
let fixed = 0

const packages = publishable()
for (const { file, manifest } of packages) {
  const directory = dirname(file)
  const { repository } = manifest
  if (!repository && fix) {
    // As text, so that the rest of the file keeps its formatting.
    const text = readFileSync(join(ROOT, file), 'utf8')
    const field = `  "repository": {\n    "type": "git",\n    "url": "${URL}",\n    "directory": "${directory}"\n  },\n`
    const next = text.replace(/^  "version": "[^"]*",\n/m, (line) => line + field)
    if (JSON.parse(next).repository?.directory !== directory) problems.push(`${file}: could not write "repository" after "version"`)
    else {
      writeFileSync(join(ROOT, file), next)
      fixed++
    }
  } else if (repository?.url !== URL || repository.directory !== directory) {
    problems.push(`${file}: "repository" is ${JSON.stringify(repository ?? null)}, not ${URL} with directory ${directory}`)
  }
}

if (fixed) console.log(`Wrote "repository" in ${fixed} packages`)
if (problems.length) {
  console.error(`npm would refuse these:\n  ${problems.join('\n  ')}\nWrite the missing ones with: bun scripts/check-repository-field.ts --fix`)
  process.exit(1)
}
console.log(`${packages.length} packages name their repository`)
