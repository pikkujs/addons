import {
  GatewayAccessDeniedError,
  WriterFencedError,
  RevisionConflictError,
} from './errors.js'
import { z } from 'zod'
import { identifier } from '../catalog.js'
import {
  idempotencyKey,
  reason,
  revision,
  type GatewaySession,
  type Installation,
} from './contracts.js'
import { checked, command, scoped, type Context, type DB } from './store.js'

const Checkpoint = z.strictObject({
  tenantId: identifier,
  installationId: identifier,
  writerId: identifier,
  through: revision,
  revision,
})
const Transfer = z.strictObject({
  expected: Checkpoint,
  nextWriterId: identifier,
  idempotencyKey,
  reason,
})

function checkpoint({ tenant }: Context) {
  return {
    tenantId: tenant.id,
    installationId: tenant.installationId,
    writerId: tenant.writerId,
    through: tenant.position,
    revision: tenant.revision,
  }
}

/** Local operator only. A handoff shares the existing database and never creates
 * a second writable copy. Both a migration and a rollback require a fresh ID. */
export function writer(
  db: DB,
  installation: Installation,
  authenticate: (token: string) => Promise<GatewaySession>,
  provisioners: WeakSet<GatewaySession['ai']>
) {
  async function provisioner(token: string) {
    const session = await authenticate(token)
    if (!provisioners.has(session.ai)) throw new GatewayAccessDeniedError()
    return scoped(db, installation, session)
  }
  return {
    async writerCheckpoint(token: string) {
      return (await provisioner(token)).run(
        'gateway:keys:manage',
        async (ctx) => checkpoint(ctx)
      )
    },
    async transferWriter(token: string, data: z.input<typeof Transfer>) {
      const context = await provisioner(token)
      const input = Transfer.parse(data)
      const { expected, nextWriterId } = input
      return command(
        context,
        'gateway:keys:manage',
        'transferWriter',
        input,
        async (ctx) => {
          const { tenant, trx } = ctx
          const current = checkpoint(ctx)
          for (const key of Object.keys(current) as (keyof typeof current)[]) {
            if (current[key] !== expected[key])
              throw new RevisionConflictError()
          }
          if (nextWriterId === current.writerId) throw new WriterFencedError()
          const history = await trx
            .selectFrom('aiCommand')
            .select('change')
            .where('tenantId', '=', tenant.id)
            .where('operation', '=', 'transferWriter')
            .execute()
          for (const row of history) {
            if (
              !row.change ||
              Checkpoint.parse(JSON.parse(row.change).expected).writerId ===
                nextWriterId
            )
              throw new WriterFencedError()
          }
          const live = await trx
            .selectFrom('aiAttempt')
            .select('id')
            .where('tenantId', '=', tenant.id)
            .where('state', 'in', ['admitted', 'dispatched'])
            .executeTakeFirst()
          const delivery = await trx
            .selectFrom('aiPublication')
            .select('id')
            .where('tenantId', '=', tenant.id)
            .where('state', '=', 'leased')
            .executeTakeFirst()
          if (live || delivery) throw new RevisionConflictError()
          await trx
            .updateTable('aiTenant')
            .set({ writerId: nextWriterId })
            .where('id', '=', tenant.id)
            .where('writerId', '=', current.writerId)
            .returning('id')
            .executeTakeFirstOrThrow()
          return {
            ...current,
            writerId: nextWriterId,
            revision: checked(current.revision + 1),
          }
        },
        {
          authorizeReplay: async ({ tenant }) => {
            if (tenant.writerId !== nextWriterId) throw new WriterFencedError()
          },
        }
      )
    },
  }
}
