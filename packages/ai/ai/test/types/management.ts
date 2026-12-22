import type { Kysely } from 'kysely'
import {
  createGateway,
  type GatewayTables,
  type Installation,
} from '@pikku/addon-ai/database'
type ApplicationTables = { authors: { id: string } }
export function connect(
  db: Kysely<ApplicationTables>,
  options: Installation,
  token: string
) {
  // @ts-expect-error the schema has to include the addon's tables
  createGateway(db, options)
  const host = db.withTables<GatewayTables>()
  const gateway = createGateway(host, options)
  return host.transaction().execute(async (trx) => {
    const account = await gateway.manage(trx, token)
    await account.getKey({ id: 'member' })
    // @ts-expect-error in-flight user transactions cannot dispatch providers
    account.admit({}, {})
    await trx.selectFrom('authors').select('id').execute()
  })
}
