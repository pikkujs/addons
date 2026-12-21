import { z } from 'zod'
import { identifier } from '../catalog.js'
import { UsageSchema } from '../pricing.js'
import { positive, reason, revision, UsageEventType } from './contracts.js'

/** One versioned wire shape for feed, webhook and offline replay. */
export const UsageEventSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: identifier,
    type: UsageEventType,
    installationId: identifier,
    tenantId: identifier,
    attemptId: identifier,
    revision: positive,
    requestId: identifier,
    subjectId: identifier,
    keyId: identifier,
    leaseId: identifier,
    keyRevision: positive,
    occurredAt: z.iso.datetime(),
    admittedAt: z.iso.datetime(),
    policyRevision: revision,
    routeRevision: positive,
    priceVersion: identifier.nullable(),
    model: identifier,
    provider: identifier,
    upstreamModel: identifier,
    mode: z.enum(['metered', 'subscription', 'local']),
    payer: z.enum(['managed', 'byok', 'local', 'subscription']),
    includesFees: z.boolean(),
    providerRequestId: z
      .string()
      .regex(/^[A-Za-z0-9._:/-]{1,256}$/)
      .nullable(),
    outcome: z.enum(['completed', 'cancelled', 'failed', 'unresolved']),
    usage: UsageSchema.extend({ totalTokens: revision }).nullable(),
    attribution: z.strictObject({
      agentId: identifier.nullable(),
      runId: identifier.nullable(),
      verified: z.literal(true),
    }),
    status: z.enum(['settled', 'unresolved', 'written_off']),
    costSource: z
      .enum(['calculated', 'provider', 'local', 'subscription', 'reconciled'])
      .nullable(),
    providerCostMicros: revision.nullable(),
    calculatedCostMicros: revision.nullable(),
    reportedCostMicros: revision.nullable(),
    varianceMicros: z.number().int().optional(),
    drift: z.boolean().optional(),
    reason: reason.optional(),
    evidenceRef: identifier.optional(),
    settlementId: identifier.optional(),
    deltaMicros: z.number().int().optional(),
  })
  .refine((event) => {
    const {
      usage,
      providerCostMicros: amount,
      status,
      costSource,
      mode,
      payer,
      type,
    } = event
    if (usage && usage.totalTokens !== usage.inputTokens + usage.outputTokens)
      return false
    if (mode === 'metered') {
      if (!event.priceVersion || !['managed', 'byok'].includes(payer))
        return false
    } else if (
      mode !== payer ||
      event.priceVersion !== null ||
      (amount !== null && amount !== 0)
    )
      return false
    if (type === 'usage.adjusted') {
      if (
        !event.settlementId ||
        event.deltaMicros === undefined ||
        !event.reason ||
        !event.evidenceRef
      )
        return false
    } else if (
      event.settlementId !== undefined ||
      event.deltaMicros !== undefined
    )
      return false
    if (type === 'usage.settled' || type === 'usage.adjusted') {
      if (status !== 'settled' || amount === null || !costSource) return false
      if (mode !== 'metered') return costSource === mode
      return costSource === 'calculated'
        ? event.calculatedCostMicros === amount
        : costSource === 'provider'
          ? event.reportedCostMicros === amount
          : costSource === 'reconciled' && !!event.evidenceRef
    }
    return (
      !!event.reason &&
      !costSource &&
      amount === null &&
      (type === 'usage.unresolved'
        ? status === 'unresolved'
        : status === 'written_off' && !!event.evidenceRef)
    )
  })
export type UsageEvent = z.infer<typeof UsageEventSchema>
