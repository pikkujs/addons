import {
  mkdir,
  readFile,
  link,
  unlink,
  writeFile,
  stat,
} from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { identifier } from '@pikku/addon-ai'
import { GatewayError, deny } from '@pikku/addon-ai/database'
import { openStore } from './src/store.js'
import { inference } from './src/http.js'
import { management } from './src/admin.js'
import { bindings, Config, required } from './src/config.js'

async function keep(path: string, candidate?: string) {
  if (candidate) {
    const temp = path + '.' + crypto.randomUUID()
    await writeFile(temp, candidate, { mode: 0o600, flag: 'wx' })
    try {
      await link(temp, path)
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
    } finally {
      await unlink(temp)
    }
  }
  const file = await stat(path)
  if (!file.isFile() || (file.mode & 0o077) !== 0) deny('forbidden')
  return (await readFile(path, 'utf8')).trim()
}
async function run() {
  const [command, directory, tenant, operation] = process.argv.slice(2)
  if (
    !directory ||
    ![
      'init',
      'bootstrap',
      'rpc',
      'checkpoint',
      'transfer',
      'maintain',
      'serve',
      'check',
    ].includes(command)
  ) {
    console.error(
      'pikku-gateway <init|bootstrap|rpc|checkpoint|transfer|maintain|serve|check> DATA_DIR [TENANT [OPERATION]]'
    )
    process.exitCode = 2
    return
  }
  const root = resolve(directory)
  await mkdir(root, { mode: 0o700, recursive: true })
  if ((await stat(root)).mode & 0o077) deny('forbidden')
  const config = Config.parse(await Bun.file(join(root, 'gateway.json')).json())
  const { installationId, writerId, port, adminPort, postgresEnv, webhooks } =
    config
  const resolveRoute = bindings(config)
  const { db, gateway } = await openStore({
    routeAvailable: (tenant, route) =>
      !!resolveRoute(
        tenant,
        route,
        route.capabilities.includes('chat') ? 'chat' : 'responses'
      ),
    initialize: command === 'init',
    installationId,
    writerId,
    hooks: webhooks,
    ...(postgresEnv
      ? { postgresURL: required(postgresEnv) }
      : { filename: join(root, 'gateway.db') }),
  })
  try {
    const admin = await management(
      gateway,
      webhooks.map((h) => new URL(h.url).host)
    )
    if (command === 'check' || command === 'init')
      return { installationId, writerId }
    if (command === 'serve') {
      const hostname = '127.0.0.1'
      const common = {
        hostname,
        maxRequestBodySize: 1048576,
        idleTimeout: 120 as const,
        development: false,
        error: () => new Response(null, { status: 500 }),
      }
      const control = adminPort
        ? Bun.serve({ ...common, port: adminPort, fetch: admin.handle })
        : undefined
      try {
        const host = Bun.serve({
          ...common,
          hostname: config.listen,
          port,
          fetch: inference(gateway, resolveRoute),
        })
        try {
          console.log('Gateway ready on ' + host.url)
          await new Promise<void>((resolve) => {
            process.once('SIGINT', () => resolve())
            process.once('SIGTERM', () => resolve())
          })
        } finally {
          await host.stop(false)
        }
      } finally {
        await control?.stop(false)
      }
      return
    }
    const tenantId = identifier.parse(tenant)
    const path = join(
      root,
      new Bun.CryptoHasher('sha256').update(tenantId).digest('hex') + '.owner'
    )
    if (command === 'bootstrap') {
      const account = await gateway.ensureOwner(
        { tenantId, subjectId: 'owner' },
        (candidate) => keep(path, candidate)
      )
      return { tenantId, keyId: account.session.ai.keyId }
    }
    const secret = await keep(path)
    const account = await gateway.connect(secret)
    if (
      account.session.ai.tenantId !== tenantId ||
      !gateway.isProvisioner(account.session)
    )
      deny('forbidden')
    if (command === 'checkpoint') return await gateway.writerCheckpoint(secret)
    if (command === 'maintain') {
      const swept = await account.sweepExpired({})
      const deliveries = webhooks.length
        ? await account.drainPublications({ limit: 10 })
        : undefined
      return { swept, deliveries, health: await account.accountingHealth() }
    }
    const data = await Bun.stdin.json()
    if (command === 'transfer')
      return await gateway.transferWriter(secret, data)
    return await admin.invoke(account.session, operation, data)
  } finally {
    await db.destroy()
  }
}
try {
  const output = await run()
  if (output !== undefined) console.log(JSON.stringify(output))
} catch (e) {
  console.error(
    e instanceof GatewayError
      ? e.code
      : 'Gateway command failed. Check configuration, credentials and input.'
  )
  process.exitCode = 1
}
