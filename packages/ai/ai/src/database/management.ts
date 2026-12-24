import {
  RevisionConflictError,
  GatewayResourceNotFoundError,
  InvalidGatewayRequestError,
} from './errors.js'
import { requireDeliveryAdmin } from './policies.js'
import { targetIdentity } from './budgets.js'
import { z } from 'zod'
import {
  identifier,
  ModelRouteSchema,
  PriceSnapshotSchema,
  OfflineCatalog,
  validateRoute,
} from '../catalog.js'
import {
  BudgetRuleSchema,
  PutWebhookSchema,
  idempotencyKey,
  revision,
} from './contracts.js'
import { command, digest, ownerOnly, type AccountContext } from './store.js'

export const ImportPricesSchema = z.strictObject({
  idempotencyKey,
  snapshot: PriceSnapshotSchema,
})
export const ActivatePricesSchema = z.strictObject({
  idempotencyKey,
  version: identifier,
  expectedVersion: identifier.nullable(),
})
export const PutRouteSchema = z.strictObject({
  idempotencyKey,
  expectedRevision: revision,
  route: ModelRouteSchema,
})
export const CreateBudgetSchema = z.strictObject({
  idempotencyKey,
  rule: BudgetRuleSchema,
})

export function management(context: AccountContext) {
  return {
    importPrices(data: z.input<typeof ImportPricesSchema>) {
      const input = ImportPricesSchema.parse(data)
      const { snapshot } = new OfflineCatalog(input.snapshot)
      return command(
        context,
        'gateway:prices:manage',
        'importPrices',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const { trx, tenant, now } = ctx
          const id = snapshot.version
          const hash = await digest(snapshot)
          const previous = await trx
            .selectFrom('aiPrice')
            .select('digest')
            .where('tenantId', '=', tenant.id)
            .where('id', '=', id)
            .executeTakeFirst()
          if (previous && previous.digest !== hash)
            throw new RevisionConflictError()
          if (!previous)
            await trx
              .insertInto('aiPrice')
              .values({
                tenantId: tenant.id,
                id,
                digest: hash,
                snapshot: JSON.stringify(snapshot),
                createdAt: now,
              })
              .execute()
          return { version: id, digest: hash }
        }
      )
    },
    activatePrices(data: z.input<typeof ActivatePricesSchema>) {
      const input = ActivatePricesSchema.parse(data)
      return command(
        context,
        'gateway:prices:manage',
        'activatePrices',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const { trx, tenant, now } = ctx
          if (tenant.activePriceVersion !== input.expectedVersion)
            throw new RevisionConflictError()
          const row = await trx
            .selectFrom('aiPrice')
            .selectAll()
            .where('tenantId', '=', tenant.id)
            .where('id', '=', input.version)
            .executeTakeFirst()
          if (!row) throw new GatewayResourceNotFoundError()
          const { snapshot } = new OfflineCatalog(JSON.parse(row.snapshot))
          if (
            snapshot.effectiveAt > now ||
            snapshot.expiresAt <= now ||
            (await digest(snapshot)) !== row.digest
          )
            throw new InvalidGatewayRequestError()
          await trx
            .updateTable('aiTenant')
            .set({ activePriceVersion: row.id })
            .where('id', '=', tenant.id)
            .execute()
          return { version: row.id, previousVersion: input.expectedVersion }
        }
      )
    },
    putRoute(data: z.input<typeof PutRouteSchema>) {
      const input = PutRouteSchema.parse(data)
      const route = validateRoute(input.route)
      return command(
        context,
        'gateway:routes:manage',
        'putRoute',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const { trx, tenant } = ctx
          const id = route.id
          const current = await trx
            .selectFrom('aiRoute')
            .select('revision')
            .where('tenantId', '=', tenant.id)
            .where('id', '=', id)
            .executeTakeFirst()
          if ((current?.revision ?? 0) !== input.expectedRevision)
            throw new RevisionConflictError()
          const revision = input.expectedRevision + 1
          const config = JSON.stringify(route)
          if (current)
            await trx
              .updateTable('aiRoute')
              .set({ revision, config })
              .where('tenantId', '=', tenant.id)
              .where('id', '=', id)
              .execute()
          else
            await trx
              .insertInto('aiRoute')
              .values({ tenantId: tenant.id, id, revision, config })
              .execute()
          await trx
            .insertInto('aiRouteTarget')
            .values({
              tenantId: tenant.id,
              model: id,
              targetId: await targetIdentity(route),
            })
            .onConflict((oc) =>
              oc.columns(['tenantId', 'model', 'targetId']).doNothing()
            )
            .execute()
          return { id, revision }
        }
      )
    },
    createBudget(data: z.input<typeof CreateBudgetSchema>) {
      const input = CreateBudgetSchema.parse(data)
      return command(
        context,
        'gateway:budgets:manage',
        'createBudget',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const { trx, tenant } = ctx
          const id = input.rule.id
          const existing = await trx
            .selectFrom('aiBudget')
            .select('id')
            .where('tenantId', '=', tenant.id)
            .where('id', '=', id)
            .executeTakeFirst()
          if (existing) throw new RevisionConflictError()
          await trx
            .insertInto('aiBudget')
            .values({
              tenantId: tenant.id,
              id,
              revision: 1,
              rule: JSON.stringify(input.rule),
              policyId: null,
              state: 'active',
            })
            .execute()
          return { id, revision: 1 }
        }
      )
    },
    putWebhook(data: z.input<typeof PutWebhookSchema>) {
      const input = PutWebhookSchema.parse(data)
      return command(
        context,
        'gateway:delivery:manage',
        'putWebhook',
        input,
        async (ctx) => {
          await requireDeliveryAdmin(ctx)
          const { trx, tenant } = ctx
          const { id, destinationRef } = input
          const current = await trx
            .selectFrom('aiSubscription')
            .select(['revision', 'events', 'destinationRef', 'state'])
            .where('tenantId', '=', tenant.id)
            .where('id', '=', id)
            .executeTakeFirst()
          if ((current?.revision ?? 0) !== input.expectedRevision)
            throw new RevisionConflictError()
          const revision = input.expectedRevision + 1
          // Keep the first continuously subscribed revision for each event type.
          const previous: Record<string, number> =
            current?.state === 'active' &&
            current.destinationRef === destinationRef
              ? JSON.parse(current.events)
              : {}
          const fields = {
            revision,
            destinationRef,
            events: JSON.stringify(
              Object.fromEntries(
                input.events.map((type) => [type, previous[type] ?? revision])
              )
            ),
            state: 'active',
          }
          if (current)
            await trx
              .updateTable('aiSubscription')
              .set(fields)
              .where('tenantId', '=', tenant.id)
              .where('id', '=', id)
              .execute()
          else
            await trx
              .insertInto('aiSubscription')
              .values({ tenantId: tenant.id, id, ...fields })
              .execute()
          return { id, revision }
        },
        { authorizeReplay: requireDeliveryAdmin }
      )
    },
  }
}
