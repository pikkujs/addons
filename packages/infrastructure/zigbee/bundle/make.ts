// Packs the Zigbee libraries into one file, vendor/zigbee.js. As they come they do not work in a program built with
// `bun build --compile`: their serial driver is native code that Bun cannot run, and their device files are loaded by a
// path made at run time, which such a program does not have.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const here = import.meta.dir
const library = dirname(Bun.resolveSync('zigbee-herdsman-converters', here))
const load = /Promise\.resolve\(`\$\{`\.\/devices\/\$\{moduleName\.slice\(0, -3\)\}`\}`\)\.then\(s => __importStar\(require\(s\)\)\)/
const index = readFileSync(join(library, 'index.js'), 'utf8')
if (!load.test(index)) throw new Error('zigbee-herdsman-converters loads its device files in another way now: look at getDefinitions in its index.js')
const devices = readdirSync(join(library, 'devices')).filter((f) => f.endsWith('.js') && f !== 'index.js')
writeFileSync(
  join(here, 'converters.gen.cjs'),
  index
    .replace(load, 'DEVICE_FILES[moduleName]()')
    .replace('"use strict";', () => {
      const files = devices.map((f) => `  ${JSON.stringify(f)}: () => require(${JSON.stringify(`zigbee-herdsman-converters/devices/${f.slice(0, -3)}`)}),`)
      return `"use strict";\nconst DEVICE_FILES = {\n${files.join('\n')}\n};`
    })
    .replace('require("./models-index.json")', () => `JSON.parse(${JSON.stringify(readFileSync(join(library, 'models-index.json'), 'utf8'))})`)
    .replace(/require\("\.\/((?:lib|converters)\/[^"]+)"\)/g, 'require("zigbee-herdsman-converters/$1")')
)

const ownVersion = /JSON\.parse\([^;]*__dirname, "\.\.\/\.\.\/", "package\.json"\)\)\.toString\(\)\)/
const { version } = JSON.parse(readFileSync(Bun.resolveSync('zigbee-herdsman/package.json', here), 'utf8'))
const packages = new Set<string>()
const result = await Bun.build({
  entrypoints: [join(here, 'entry.ts')],
  target: 'node',
  format: 'esm',
  outdir: resolve(here, '../vendor'),
  naming: 'zigbee.js',
  plugins: [{
    name: 'pikku-zigbee',
    setup(build) {
      build.onResolve({ filter: /^@serialport\/bindings-cpp$/ }, () => ({ path: join(here, 'serial-port.ts') }))
      build.onResolve({ filter: /^zigbee-on-host/ }, () => ({ path: join(here, 'ccm.ts') }))
      build.onLoad({ filter: /node_modules/ }, ({ path }) => {
        packages.add(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/.exec(path)![0])
        // It reads its own version from its package.json, which is not there any more.
        if (!path.endsWith('zigbee-herdsman/dist/utils/backup.js')) return undefined
        const contents = readFileSync(path, 'utf8').replace(ownVersion, () => JSON.stringify({ version }))
        return { contents, loader: 'js' }
      })
    },
  }],
})
if (!result.success) throw new AggregateError(result.logs)
const text = await result.outputs[0]!.text()
if (/node-gyp-build|\.node"/.test(text)) throw new Error('A native driver is still in the bundle')

const root = resolve(here, '../../../..')
if (text.includes(root)) throw new Error(`The bundle still looks for files in ${root}: ${text.split('\n').find((line) => line.includes(root))}`)

// Their licences ask for the notice to come along.
const licenses = [...packages].sort().map((folder) => {
  const { name, version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
  const file = readdirSync(folder).find((f) => /^licen[cs]e/i.test(f))
  // "(MIT OR GPL-2.0)" leaves the choice to us
  if (!/^(\(MIT OR [^()]+\)|MIT|ISC|Apache-2\.0|BSD-[23]-Clause|0BSD)$/.test(license)) throw new Error(`${name} has the licence ${license}: check that it may be shipped`)
  return `${name} ${version} (${license})\n\n${file && existsSync(join(folder, file)) ? readFileSync(join(folder, file), 'utf8').trim() : ''}\n`
})
writeFileSync(resolve(here, '../vendor/LICENSES.txt'), licenses.join(`\n${'-'.repeat(80)}\n\n`))
console.log(`vendor/zigbee.js: ${(text.length / 1e6).toFixed(1)} MB, ${devices.length} device files, ${licenses.length} packages`)
