import {
  GatewayAccessDeniedError,
  RevisionConflictError,
  GatewayResourceNotFoundError,
  InvalidGatewayRequestError,
} from './errors.js'
import { z } from 'zod'
import { sql } from 'kysely'
import {
  identifier,
  ModelRouteSchema,
  PriceEntrySchema,
  validateRoute,
  type ModelRoute,
} from '../catalog.js'
import { CostError } from '../money.js'
import { priceCeiling } from '../pricing.js'
import {
  ByIdSchema,
  PageSchema,
  page,
  revision,
  positive,
  revisionCommand,
} from './contracts.js'
import {
  command,
  checked,
  ownerOnly,
  type AccountContext,
  type Context,
} from './store.js'
import { historicalModels, requireActivePolicies } from './policies.js'
import { resolveRoute, priceFor } from './budgets.js'

export const ModelInput = z.strictObject({ model: identifier })
export const EstimateInput = ModelInput.extend({
  inputTokens: revision,
  outputTokens: revision,
})
export const ModelOutput = ModelRouteSchema.pick({
  id: true,
  capabilities: true,
  maxInputTokens: true,
  maxOutputTokens: true,
})
export const EstimateOutput = ModelInput.extend({
  priceVersion: identifier.nullable(),
  upperBoundMicros: revision,
})
export const PriceOutput = ModelInput.extend({
  priceVersion: identifier.nullable(),
  entries: z.array(PriceEntrySchema),
})
export const RouteOutput = z.strictObject({
  id: identifier,
  revision: positive,
  route: ModelRouteSchema,
})
export const DisableRouteSchema = z.strictObject(revisionCommand)
export const PriceInfo = z.strictObject({
  id: identifier,
  createdAt: revision,
  digest: identifier,
  active: z.boolean(),
})
export const UsageFilterSchema = z.strictObject({
  from: revision,
  until: positive,
  model: identifier.optional(),
  keyId: identifier.optional(),
  provider: identifier.optional(),
  agentId: identifier.optional(),
  groupBy: z.enum(['model', 'keyId', 'agentId', 'day']).optional(),
})
const Totals = z.strictObject({
  settled: revision,
  unresolved: revision,
  inputTokens: revision,
  outputTokens: revision,
  providerCostMicros: revision,
})
export const UsageSummarySchema = Totals.extend({
  groups: z
    .array(Totals.extend({ value: identifier.nullable() }))
    .max(100)
    .optional(),
})

function capabilities({
  id,
  capabilities,
  maxInputTokens,
  maxOutputTokens,
}: ModelRoute) {
  return { id, capabilities, maxInputTokens, maxOutputTokens }
}
function routeDetail(row: { id: string; config: string; revision: number }) {
  return {
    id: row.id,
    revision: row.revision,
    route: validateRoute(JSON.parse(row.config)),
  }
}
async function routeById({ trx, tenant }: Context, id: string) {
  const row = await trx
    .selectFrom('aiRoute')
    .selectAll()
    .where('tenantId', '=', tenant.id)
    .where('id', '=', id)
    .executeTakeFirst()
  if (!row) throw new GatewayResourceNotFoundError()
  return routeDetail(row)
}
async function usage(ctx: Context, input: z.output<typeof UsageFilterSchema>) {
  const { trx, tenant, actor } = ctx
  const { from, until, groupBy } = input
  if (until <= from || until - from > 366 * 86400000)
    throw new InvalidGatewayRequestError()
  if (!actor.grants.owner && input.keyId && input.keyId !== actor.key.id)
    throw new GatewayAccessDeniedError()
  const keyId = actor.grants.owner ? input.keyId : actor.key.id
  let query = trx
    .selectFrom('aiAttempt')
    .where('tenantId', '=', tenant.id)
    .where('admittedAt', '>=', from)
    .where('admittedAt', '<', until)
    .where('state', 'in', ['settled', 'unresolved'])
  const permitted = await historicalModels(ctx)
  if (permitted)
    query = permitted.length
      ? query.where('model', 'in', permitted)
      : query.where('model', '=', '')
  if (keyId) query = query.where('keyId', '=', keyId)
  if (input.provider) query = query.where('provider', '=', input.provider)
  if (input.agentId) query = query.where('agentId', '=', input.agentId)
  if (input.model) query = query.where('model', '=', input.model)
  const grouped =
    groupBy === 'day'
      ? sql<string>`cast(${sql.ref('admittedAt')} / 86400000 as text)`
      : groupBy
        ? sql<string | null>`${sql.ref(groupBy)}`
        : sql<null>`null`
  const rows = await query
    .select((eb) => [
      grouped.as('dimension'),
      eb.fn.countAll().filterWhere('state', '=', 'settled').as('settled'),
      eb.fn.countAll().filterWhere('state', '=', 'unresolved').as('unresolved'),
      eb.fn.sum('settledMicros').as('providerCostMicros'),
      eb.fn.sum('inputTokens').as('inputTokens'),
      eb.fn.sum('outputTokens').as('outputTokens'),
    ])
    .$if(!!groupBy, (q) => q.groupBy(grouped))
    .orderBy('dimension')
    .limit(101)
    .execute()
  if (rows.length > 100) throw new InvalidGatewayRequestError()
  const totals = {
    settled: 0,
    unresolved: 0,
    inputTokens: 0,
    outputTokens: 0,
    providerCostMicros: 0,
  }
  const groups = rows.map((row) => {
    const counts = {
      settled: checked(row.settled),
      unresolved: checked(row.unresolved),
      providerCostMicros: checked(row.providerCostMicros ?? 0),
      inputTokens: checked(row.inputTokens ?? 0),
      outputTokens: checked(row.outputTokens ?? 0),
    }
    for (const name of Object.keys(totals) as (keyof typeof totals)[])
      totals[name] = checked(totals[name] + counts[name])
    const value =
      groupBy === 'day'
        ? new Date(checked(row.dimension) * 86400000).toISOString().slice(0, 10)
        : row.dimension
    return { value, ...counts }
  })
  return { ...totals, ...(groupBy ? { groups } : {}) }
}

export function discovery(context: AccountContext) {
  return {
    listModels(data: z.input<typeof PageSchema>) {
      const { limit, after } = PageSchema.parse(data)
      return context.run('gateway:models:read', async (ctx) => {
        const allowed = await requireActivePolicies(ctx, ctx.actor.grants)
        const models: z.output<typeof ModelOutput>[] = []
        if (allowed?.length === 0) return page(models, limit)
        let query = ctx.trx
          .selectFrom('aiRoute')
          .selectAll()
          .where('tenantId', '=', ctx.tenant.id)
        if (allowed) query = query.where('id', 'in', allowed)
        if (after) query = query.where('id', '>', after)
        // Bound the scan even when a catalog contains many disabled or unavailable routes.
        const rows = await query.orderBy('id').limit(501).execute()
        for (const row of rows.slice(0, 500)) {
          const route = validateRoute(JSON.parse(row.config))
          if (!route.enabled || route.id !== row.id) continue
          if (ctx.routeAvailable && !ctx.routeAvailable(ctx.tenant.id, route))
            continue
          try {
            await priceFor(ctx, route)
            models.push(capabilities(route))
            if (models.length > limit) return page(models, limit)
          } catch (error) {
            if (
              !(error instanceof CostError) ||
              error.code !== 'price_unavailable'
            )
              throw error
          }
        }
        return { items: models, next: rows.length > 500 ? rows[499]!.id : null }
      })
    },
    getModelCapabilities(data: z.input<typeof ModelInput>) {
      const { model } = ModelInput.parse(data)
      return context.run('gateway:models:read', async (ctx) => {
        const { route } = await resolveRoute(ctx, model)
        await priceFor(ctx, route)
        return capabilities(route)
      })
    },
    getPrice(data: z.input<typeof ModelInput>) {
      const { model } = ModelInput.parse(data)
      return context.run('gateway:prices:read', async (ctx) => {
        const { route } = await resolveRoute(ctx, model)
        const { priceVersion, entries } = await priceFor(ctx, route)
        return { model, priceVersion, entries }
      })
    },
    estimateCost(data: z.input<typeof EstimateInput>) {
      const input = EstimateInput.parse(data)
      return context.run('gateway:prices:read', async (ctx) => {
        const { route } = await resolveRoute(ctx, input.model)
        const lock = await priceFor(ctx, route)
        return {
          model: input.model,
          priceVersion: lock.priceVersion,
          upperBoundMicros: priceCeiling(lock, input),
        }
      })
    },
    getUsageSummary(data: z.input<typeof UsageFilterSchema>) {
      const input = UsageFilterSchema.parse(data)
      return context.run('gateway:usage:read', (ctx) => usage(ctx, input))
    },
    listPriceVersions(data: z.input<typeof PageSchema>) {
      const { limit, after } = PageSchema.parse(data)
      return context.run('gateway:prices:read', async (ctx) => {
        ownerOnly(ctx)
        let query = ctx.trx
          .selectFrom('aiPrice')
          .select(['id', 'digest', 'createdAt'])
          .where('tenantId', '=', ctx.tenant.id)
        if (after) query = query.where('id', '>', after)
        const rows = await query
          .orderBy('id')
          .limit(limit + 1)
          .execute()
        return page(
          rows.map((row) => ({
            ...row,
            createdAt: checked(row.createdAt),
            active: row.id === ctx.tenant.activePriceVersion,
          })),
          limit
        )
      })
    },
    listRoutes(data: z.input<typeof PageSchema>) {
      const { limit, after } = PageSchema.parse(data)
      return context.run('gateway:routes:read', async (ctx) => {
        ownerOnly(ctx)
        let query = ctx.trx
          .selectFrom('aiRoute')
          .selectAll()
          .where('tenantId', '=', ctx.tenant.id)
        if (after) query = query.where('id', '>', after)
        const rows = await query
          .orderBy('id')
          .limit(limit + 1)
          .execute()
        return page(rows.map(routeDetail), limit)
      })
    },
    getRoute(data: z.input<typeof ByIdSchema>) {
      const { id } = ByIdSchema.parse(data)
      return context.run('gateway:routes:read', async (ctx) => {
        ownerOnly(ctx)
        return routeById(ctx, id)
      })
    },
    disableRoute(data: z.input<typeof DisableRouteSchema>) {
      const input = DisableRouteSchema.parse(data)
      return command(
        context,
        'gateway:routes:manage',
        'disableRoute',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const {
            id,
            route,
            revision: current,
          } = await routeById(ctx, input.id)
          if (current !== input.expectedRevision || !route.enabled)
            throw new RevisionConflictError()
          const revision = current + 1
          await ctx.trx
            .updateTable('aiRoute')
            .set({
              revision,
              config: JSON.stringify({ ...route, enabled: false }),
            })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', id)
            .execute()
          return { id, revision }
        }
      )
    },
  }
}
