import {
  GatewayAccessDeniedError,
  GatewayResourceNotFoundError,
  BudgetExhaustedError,
  ConcurrencyLimitError,
  PolicySuspendedError,
  AccountingUnavailableError,
} from './errors.js'
import { requireActivePolicies } from './policies.js'
import { sql } from 'kysely'
import {
  identifier,
  lockRoute,
  OfflineCatalog,
  validateRoute,
  type ModelRequest,
  type ModelRoute,
} from '../catalog.js'
import { priceCeiling } from '../pricing.js'
import type { AttemptOptions, BudgetStatus, BudgetWindow } from '../ports.js'
import { BudgetRuleSchema, type BudgetRule } from './contracts.js'
import { checked, digest, type Context } from './store.js'

const day = 86400000
/** An admission contributes from its timestamp until, but excluding, its expiry. */
export function windowAt(now: number, period: BudgetWindow) {
  if (period === '1mo') {
    const date = new Date(now)
    const start = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)
    return {
      start,
      release: () => Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1),
    }
  }
  const duration = { '1d': 1, '7d': 7, '30d': 30 }[period] * day
  return {
    start: Math.max(0, now - duration + 1),
    release: (admittedAt: number) => checked(admittedAt + duration),
  }
}

export const targetIdentity = (route: ModelRoute) =>
  digest([route.mode, route.provider, route.upstreamModel])
export function matches(
  rule: BudgetRule,
  route: ModelRoute,
  ctx: Context,
  aliases: Set<string>
) {
  const { key, grants } = ctx.actor
  return (
    (!rule.keyId || rule.keyId === key.id) &&
    (!rule.subjectId || grants.subjects.includes(rule.subjectId)) &&
    (!rule.agentId || rule.agentId === grants.agentId) &&
    (!rule.runId || rule.runId === grants.runId) &&
    (!rule.provider || rule.provider === route.provider) &&
    (!rule.model ||
      rule.model === '*' ||
      aliases.has(rule.model) ||
      rule.model === route.upstreamModel ||
      rule.model === route.provider + '/' + route.upstreamModel)
  )
}

export async function resolveRoute(ctx: Context, model: string) {
  const { trx, tenant, actor } = ctx
  identifier.parse(model)
  const allows = await requireActivePolicies(ctx, actor.grants)
  if (allows !== null && !allows.includes(model))
    throw new GatewayAccessDeniedError()
  const row = await trx
    .selectFrom('aiRoute')
    .selectAll()
    .where('tenantId', '=', tenant.id)
    .where('id', '=', model)
    .executeTakeFirst()
  if (!row) throw new GatewayResourceNotFoundError()
  const route = validateRoute(JSON.parse(row.config))
  if (!route.enabled || route.id !== model) throw new GatewayAccessDeniedError()
  if (ctx.routeAvailable && !ctx.routeAvailable(tenant.id, route))
    throw new GatewayResourceNotFoundError()
  return { route, revision: row.revision }
}

// A model listing can inspect hundreds of routes. Decode and verify a single immutable
// snapshot per guarded transaction. Never reuse a previous transaction's active version.
const transactionCatalogs = new WeakMap<Context, OfflineCatalog>()
export async function priceFor(
  ctx: Context,
  route: ModelRoute,
  request?: ModelRequest
) {
  const { tenant, trx, now } = ctx
  let catalog = transactionCatalogs.get(ctx)
  if (!catalog && tenant.activePriceVersion && route.mode === 'metered') {
    const row = await trx
      .selectFrom('aiPrice')
      .selectAll()
      .where('tenantId', '=', tenant.id)
      .where('id', '=', tenant.activePriceVersion)
      .executeTakeFirst()
    if (row) {
      catalog = new OfflineCatalog(JSON.parse(row.snapshot))
      if (
        catalog.snapshot.version !== row.id ||
        (await digest(catalog.snapshot)) !== row.digest
      )
        throw new AccountingUnavailableError()
      transactionCatalogs.set(ctx, catalog)
    }
  }
  return lockRoute(
    route,
    request ?? {
      model: route.id,
      provider: route.provider,
      upstreamModel: route.upstreamModel,
      stream: false,
      tools: false,
      structuredOutput: false,
      endpoint: route.capabilities.includes('chat') ? 'chat' : 'responses',
    },
    catalog,
    now
  )
}

const activeStates = ['admitted', 'dispatched', 'unresolved']

/**
 * Calculate from the historical attempt facts, never from a resettable balance.
 * A new or stricter rule immediately sees matching spend and outstanding work.
 */
async function balance(ctx: Context, rule: BudgetRule) {
  const { trx, tenant, now } = ctx
  const window = windowAt(now, rule.period)
  let q = trx.selectFrom('aiAttempt').where('tenantId', '=', tenant.id)
  if (rule.keyId) q = q.where('keyId', '=', rule.keyId)
  if (rule.agentId) q = q.where('agentId', '=', rule.agentId)
  if (rule.runId) q = q.where('runId', '=', rule.runId)
  if (rule.provider) q = q.where('provider', '=', rule.provider)
  if (rule.subjectId)
    q = q.where(
      'keyId',
      'in',
      trx
        .selectFrom('aiMember')
        .select('keyId')
        .where('tenantId', '=', tenant.id)
        .where('subjectId', '=', rule.subjectId)
    )
  const model = rule.model
  if (model && model !== '*')
    q = q.where((eb) =>
      eb.or([
        eb('model', '=', model),
        eb('upstreamModel', '=', model),
        eb(
          'targetId',
          'in',
          trx
            .selectFrom('aiRouteTarget')
            .select('targetId')
            .where('tenantId', '=', tenant.id)
            .where('model', '=', model)
        ),
        eb(
          sql<string>`${eb.ref('provider')} || '/' || ${eb.ref('upstreamModel')}`,
          '=',
          model
        ),
      ])
    )
  const paid = await q
    .where('admittedAt', '>=', window.start)
    .where('admittedAt', '<=', now)
    .where('settledMicros', '>', 0)
    .select((eb) => [
      eb.fn.sum('settledMicros').as('spent'),
      eb.fn.min('admittedAt').as('oldest'),
    ])
    .executeTakeFirstOrThrow()
  const pending = await q
    .where('state', 'in', activeStates)
    .select((eb) => [
      eb.fn.countAll().as('pending'),
      eb.fn
        .sum(rule.enforcement === 'reserved' ? 'ceilingMicros' : 'heldMicros')
        .as('held'),
    ])
    .executeTakeFirstOrThrow()
  const settledMicros = checked(paid.spent ?? 0)
  const heldMicros = checked(pending.held ?? 0)
  const remainingMicros = Math.max(
    0,
    rule.limitMicros - checked(settledMicros + heldMicros)
  )
  const limit = {
    id: rule.id,
    period: rule.period,
    enforcement: rule.enforcement,
    limitMicros: rule.limitMicros,
    settledMicros,
    heldMicros,
    remainingMicros,
    nextReleaseAt:
      paid.oldest === null ? null : window.release(checked(paid.oldest)),
  }
  return { limit, pending: checked(pending.pending) }
}

export async function evaluate(
  ctx: Context,
  model: string,
  request?: ModelRequest | Omit<ModelRequest, 'provider' | 'upstreamModel'>,
  options: AttemptOptions = {}
) {
  const { tenant, actor, trx, now } = ctx
  const { route, revision } = await resolveRoute(ctx, model)
  const price = await priceFor(
    ctx,
    route,
    request && {
      provider: route.provider,
      upstreamModel: route.upstreamModel,
      ...request,
    }
  )
  const targetId = await targetIdentity(route)
  const targets = await trx
    .selectFrom('aiRouteTarget')
    .select('model')
    .where('tenantId', '=', tenant.id)
    .where('targetId', '=', targetId)
    .execute()
  const aliases = new Set(targets.map((row) => row.model))
  if (!aliases.has(model)) throw new AccountingUnavailableError()
  const inputBound = options.inputTokenBound ?? route.maxInputTokens
  const maxOutputTokens = options.maxOutputTokens ?? route.maxOutputTokens
  const ceilingMicros = priceCeiling(price, {
    inputTokens: inputBound,
    outputTokens: maxOutputTokens,
  })
  const open = await trx
    .selectFrom('aiAttempt')
    .where('tenantId', '=', tenant.id)
    .where('keyId', '=', actor.key.id)
    .where('state', 'in', activeStates)
    .select((eb) => eb.fn.countAll().as('pending'))
    .executeTakeFirstOrThrow()
  let rejection:
    | BudgetExhaustedError
    | PolicySuspendedError
    | ConcurrencyLimitError
    | undefined
  if (checked(open.pending) >= actor.grants.maxConcurrent)
    rejection = new ConcurrencyLimitError()
  const limits: BudgetStatus['limits'] = []
  const allocations: {
    budgetId: string
    revision: number
    heldMicros: number
  }[] = []
  let heldMicros = 0
  const rules = await trx
    .selectFrom('aiBudget')
    .selectAll()
    .where('tenantId', '=', tenant.id)
    .where('state', '!=', 'retired')
    .orderBy('id')
    .execute()
  for (const row of rules) {
    const rule = BudgetRuleSchema.parse(JSON.parse(row.rule))
    if (!matches(rule, route, ctx, aliases)) continue
    const { limit, pending } = await balance(ctx, rule)
    const reserve = rule.enforcement === 'reserved' ? ceilingMicros : 0
    if (row.state !== 'active') rejection = new PolicySuspendedError()
    else if (pending >= rule.maxConcurrent)
      rejection ??= new ConcurrencyLimitError()
    else if (!limit.remainingMicros || limit.remainingMicros < reserve)
      rejection ??= new BudgetExhaustedError()
    if (actor.grants.owner || rule.keyId === actor.key.id) limits.push(limit)
    heldMicros = Math.max(heldMicros, reserve)
    allocations.push({
      budgetId: rule.id,
      revision: row.revision,
      heldMicros: reserve,
    })
  }
  return {
    price,
    targetId,
    routeRevision: revision,
    inputBound,
    maxOutputTokens,
    ceilingMicros,
    heldMicros,
    allocations,
    rejection,
    status: { model, asOf: now, eligible: !rejection, limits },
  }
}
