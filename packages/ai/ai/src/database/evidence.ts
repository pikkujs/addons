import {
  IdempotencyConflictError,
  InvalidGatewayRequestError,
} from './errors.js'
import type { PriceLock } from '../catalog.js'
import { priceAttempt, type CostDecision, type Evidence } from '../pricing.js'
import { digest, type Context } from './store.js'
import type { Intent, Resolution } from './events.js'

/** One provider request belongs to one attempt. A report reference identifies one immutable line revision. */
async function claim(
  ctx: Context,
  intent: Intent,
  price: PriceLock,
  kind: 'request' | 'report',
  reference: string
) {
  const { tenant, trx, now } = ctx
  const key = await digest([
    kind,
    price.route.provider,
    price.route.credentialRef,
    reference,
  ])
  const previous = await trx
    .selectFrom('aiEvidence')
    .select('attemptId')
    .where('tenantId', '=', tenant.id)
    .where('id', '=', key)
    .executeTakeFirst()
  if (previous) return kind === 'request' && previous.attemptId === intent.id
  await trx
    .insertInto('aiEvidence')
    .values({
      tenantId: tenant.id,
      id: key,
      kind,
      attemptId: intent.id,
      revision: intent.revision + 1,
      recordedAt: now,
    })
    .execute()
  return true
}
export async function resolveEvidence(
  ctx: Context,
  intent: Intent,
  price: PriceLock,
  evidence: Evidence,
  resolution?: Resolution
): Promise<CostDecision> {
  const decision = priceAttempt(price, evidence)
  if (resolution?.action === 'write_off') {
    return {
      status: 'unresolved',
      reason: 'written_off',
      costSource: null,
      providerCostMicros: null,
      calculatedCostMicros: null,
      reportedCostMicros: null,
    }
  }
  if (
    evidence.dispatched &&
    evidence.providerRequestId &&
    !(await claim(ctx, intent, price, 'request', evidence.providerRequestId))
  ) {
    if (resolution) throw new IdempotencyConflictError()
    return {
      status: 'unresolved',
      reason: 'provider_request_conflict',
      costSource: null,
      providerCostMicros: null,
      calculatedCostMicros: decision.calculatedCostMicros,
      reportedCostMicros: decision.reportedCostMicros,
    }
  }
  if (resolution) {
    if (!(await claim(ctx, intent, price, 'report', resolution.evidenceRef)))
      throw new IdempotencyConflictError()
    if (decision.status !== 'settled') throw new InvalidGatewayRequestError()
    if (price.route.mode === 'metered')
      return { ...decision, costSource: 'reconciled' }
  }
  return decision
}
