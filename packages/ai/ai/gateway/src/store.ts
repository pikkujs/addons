import { deliveries } from './hooks.js'
import type { Config } from './config.js'
import {
  requirePikkuSchema,
  webhookSchema,
  applyPikkuSchemas,
  type PikkuSchema,
} from '@pikku/kysely'
import { createBunSqliteKysely } from '@pikku/kysely-bun-sqlite'
import { CamelCasePlugin, Kysely, sql } from 'kysely'
import postgres from 'postgres'
import { PostgresJSDialect } from 'kysely-postgres-js'
import {
  createGateway,
  type Installation,
  type GatewayTables,
} from '@pikku/addon-ai/database'
import tables from '@pikku/addon-ai/.pikku/db/pikku-db-meta.gen.json' with { type: 'json' }

export async function openStore(
  options: Installation & {
    initialize?: boolean
    hooks?: Config['webhooks']
  } & ({ filename: string } | { postgresURL: string })
) {
  const db =
    'filename' in options
      ? createBunSqliteKysely<GatewayTables>({ filename: options.filename })
      : new Kysely<GatewayTables>({
          dialect: new PostgresJSDialect({
            postgres: postgres(options.postgresURL, { max: 8 }),
          }),
          plugins: [new CamelCasePlugin()],
        })
  try {
    if ('filename' in options) {
      await sql`pragma busy_timeout=10000`.execute(db)
      if (options.filename !== ':memory:')
        await sql`pragma journal_mode=wal`.execute(db)
    }
    const ai = { name: 'ai', tables: tables as PikkuSchema['tables'] }
    if (options.initialize) await applyPikkuSchemas(db, [ai, webhookSchema])
    await requirePikkuSchema(db, ai)
    const { installationId, writerId } = options
    const webhooks = options.hooks?.length
      ? await deliveries(db, options.hooks)
      : options.webhooks
    return {
      db,
      webhooks,
      gateway: createGateway(db, {
        installationId,
        writerId,
        webhooks,
        routeAvailable: options.routeAvailable,
      }),
    }
  } catch (error) {
    await db.destroy()
    throw error
  }
}
