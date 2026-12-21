import type { PriceLock } from '../catalog.js'
import type { CostDecision, Evidence } from '../pricing.js'
import type { GatewayTables } from '../../db/tables.js'
import { UsageEventSchema } from './usage-event.js'
import { checked, id, type Context } from './store.js'

export type Resolution = {
  action: 'settle' | 'adjust' | 'write_off'
  evidenceRef: string
  reason: string
  settlementId?: string
  deltaMicros?: number
}
export type Intent = GatewayTables['aiAttempt']

/** Commit order is the feed order. Queue/service calls are prohibited inside this function. */
export async function publish(
  ctx: Context,
  intent: Intent,
  evidence: Evidence,
  decision: CostDecision,
  resolution?: Resolution
) {
  const { tenant, trx, now } = ctx
  const tenantId = tenant.id
  const eventId = id('evt')
  const position = checked(tenant.position + 1)
  const revision = intent.revision + 1
  const price: PriceLock = JSON.parse(intent.priceLock)
  const {
    id: attemptId,
    subjectId,
    keyId,
    model,
    provider,
    upstreamModel,
  } = intent
  const type =
    resolution?.action === 'adjust'
      ? 'usage.adjusted'
      : resolution?.action === 'write_off'
        ? 'usage.written_off'
        : decision.status === 'settled'
          ? 'usage.settled'
          : 'usage.unresolved'
  const admittedAt = checked(intent.admittedAt)
  const usage = evidence.usage
  const payload = UsageEventSchema.parse({
    schemaVersion: 1,
    id: eventId,
    type,
    installationId: tenant.installationId,
    tenantId,
    attemptId,
    revision,
    requestId: intent.requestId,
    subjectId,
    keyId,
    leaseId: intent.leaseId,
    keyRevision: intent.keyRevision,
    occurredAt: new Date(now).toISOString(),
    admittedAt: new Date(admittedAt).toISOString(),
    policyRevision: checked(intent.policyRevision),
    routeRevision: intent.routeRevision,
    priceVersion: price.priceVersion,
    model,
    provider,
    upstreamModel,
    mode: price.route.mode,
    payer: price.route.payer,
    includesFees: price.route.report?.includesFees ?? false,
    providerRequestId: evidence.providerRequestId ?? null,
    outcome: evidence.outcome,
    usage: usage
      ? {
          ...usage,
          totalTokens: checked(usage.inputTokens + usage.outputTokens),
        }
      : null,
    attribution: {
      agentId: intent.agentId,
      runId: intent.runId,
      verified: true,
    },
    ...decision,
    ...(resolution && {
      reason: resolution.reason,
      evidenceRef: resolution.evidenceRef,
      ...(resolution.action === 'write_off' && { status: 'written_off' }),
      ...(resolution.action === 'adjust' && {
        settlementId: resolution.settlementId,
        deltaMicros: resolution.deltaMicros,
      }),
    }),
  })
  await trx
    .updateTable('aiTenant')
    .set({ position })
    .where('id', '=', tenantId)
    .execute()
  await trx
    .insertInto('aiEvent')
    .values({
      tenantId,
      id: eventId,
      position,
      attemptId,
      revision,
      type,
      subjectId,
      keyId,
      model,
      provider,
      occurredAt: now,
      admittedAt,
      payload: JSON.stringify(payload),
    })
    .execute()
  const subscriptions = await trx
    .selectFrom('aiSubscription')
    .selectAll()
    .where('tenantId', '=', tenantId)
    .where('state', '=', 'active')
    .execute()
  for (const sub of subscriptions) {
    if (!Object.hasOwn(JSON.parse(sub.events), type)) continue
    await trx
      .insertInto('aiPublication')
      .values({
        tenantId,
        eventId,
        id: id('pub'),
        failures: 0,
        subscriptionId: sub.id,
        subscriptionRevision: sub.revision,
        destinationRef: sub.destinationRef,
        deliveryId: null,
        jobId: null,
        state: 'pending',
        availableAt: now,
        fence: 0,
      })
      .execute()
  }
  tenant.position = position
  return payload
}
