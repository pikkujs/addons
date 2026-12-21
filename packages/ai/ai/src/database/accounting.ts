import { z } from 'zod'
import { identifier, type PriceLock } from '../catalog.js'
import { EvidenceSchema, type CostDecision, type Evidence } from '../pricing.js'
import type { Attempt, AttemptAuthority, BudgetReader } from '../ports.js'
import { resolveEvidence } from './evidence.js'
import { evaluate } from './budgets.js'
import { deny, idempotencyKey, positive } from './contracts.js'
import { publish, type Intent, type Resolution } from './events.js'
import {
  checked,
  digest,
  id,
  type Context,
  type AccountContext,
} from './store.js'

const optionsSchema = z.strictObject({
  idempotencyKey: idempotencyKey.optional(),
  fingerprint: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  maxOutputTokens: positive.optional(),
  inputTokenBound: positive.optional(),
})
const requestSchema = z.strictObject({
  model: identifier,
  provider: identifier,
  upstreamModel: identifier,
  stream: z.boolean(),
  tools: z.boolean(),
  structuredOutput: z.boolean(),
  endpoint: z.enum(['chat', 'responses']).optional(),
})
export const BudgetStatusInput = z.strictObject({ model: identifier })

async function ownIntent(ctx: Context, attempt: Attempt): Promise<Intent> {
  const { tenant, trx, actor } = ctx
  const row = await trx
    .selectFrom('aiAttempt')
    .selectAll()
    .where('tenantId', '=', tenant.id)
    .where('id', '=', attempt.id)
    .where('keyId', '=', actor.key.id)
    .where('leaseId', '=', actor.session.ai.leaseId)
    .where('subjectId', '=', actor.session.userId)
    .executeTakeFirst()
  if (!row || row.fence !== attempt.fence) deny('attempt_fenced')
  return row
}

export async function record(
  ctx: Context,
  intent: Intent,
  evidence: Evidence,
  terminalHash: string,
  resolution?: Resolution
) {
  const { tenant, trx } = ctx
  const price: PriceLock = JSON.parse(intent.priceLock)
  const decision = await resolveEvidence(
    ctx,
    intent,
    price,
    evidence,
    resolution
  )
  const settledMicros = decision.providerCostMicros
  if (
    (settledMicros !== null && settledMicros > checked(intent.ceilingMicros)) ||
    (evidence.usage?.inputTokens ?? 0) > intent.inputBound ||
    (evidence.usage?.outputTokens ?? 0) > intent.maxOutputTokens
  ) {
    const budgets = trx
      .selectFrom('aiAllocation')
      .select('budgetId')
      .where('tenantId', '=', tenant.id)
      .where('attemptId', '=', intent.id)
    const suspended = await trx
      .updateTable('aiBudget')
      .set((eb) => ({ state: 'suspended', revision: eb('revision', '+', 1) }))
      .where('tenantId', '=', tenant.id)
      .where('state', '=', 'active')
      .where('id', 'in', budgets)
      .executeTakeFirst()
    // Invalidate admitted work before another dispatch can use a suspended limit.
    if (suspended.numUpdatedRows > 0n)
      await trx
        .updateTable('aiTenant')
        .set({ revision: checked(tenant.revision + 1) })
        .where('id', '=', tenant.id)
        .execute()
  }
  await trx
    .updateTable('aiAttempt')
    .set({
      state:
        resolution?.action === 'write_off' ? 'written_off' : decision.status,
      revision: intent.revision + 1,
      heldMicros:
        decision.status === 'unresolved' && !resolution
          ? checked(intent.heldMicros)
          : 0,
      settledMicros,
      inputTokens: evidence.usage?.inputTokens ?? null,
      outputTokens: evidence.usage?.outputTokens ?? null,
      providerRequestId: evidence.providerRequestId ?? null,
      decision: JSON.stringify(decision),
      evidence: JSON.stringify(evidence),
      terminalHash,
    })
    .where('tenantId', '=', tenant.id)
    .where('id', '=', intent.id)
    .where('fence', '=', intent.fence)
    .returning('id')
    .executeTakeFirstOrThrow()
  if (decision.status !== 'not_dispatched')
    await publish(ctx, intent, evidence, decision, resolution)
  return decision
}

export function accounting(
  context: AccountContext
): AttemptAuthority & BudgetReader {
  return {
    getBudgetStatus(input) {
      const { model } = BudgetStatusInput.parse(input)
      return context.run(
        'gateway:budgets:read',
        async (ctx) => (await evaluate(ctx, model)).status
      )
    },
    async admit(rawRequest, rawOptions) {
      const request = requestSchema.parse(rawRequest)
      const options = optionsSchema.parse(rawOptions)
      if (options.idempotencyKey && !options.fingerprint)
        deny('invalid_request')
      const dedupe = await digest(options.idempotencyKey ?? id('once'))
      const fingerprint = await digest({ request, options })
      return context.run('gateway:inference:invoke', async (ctx) => {
        const { tenant, trx, actor, now } = ctx
        const tenantId = tenant.id,
          keyId = actor.key.id
        const previous = await trx
          .selectFrom('aiAttempt')
          .select('fingerprint')
          .where('tenantId', '=', tenantId)
          .where('keyId', '=', keyId)
          .where('dedupe', '=', dedupe)
          .executeTakeFirst()
        if (previous)
          deny(
            previous.fingerprint === fingerprint
              ? 'attempt_exists'
              : 'idempotency_conflict'
          )
        const {
          price,
          targetId,
          rejection,
          routeRevision,
          allocations,
          heldMicros,
          ceilingMicros,
          inputBound,
          maxOutputTokens,
        } = await evaluate(ctx, request.model, request, options)
        if (rejection) deny(rejection)
        const attemptId = id('att')
        const fence = 1
        await trx
          .insertInto('aiAttempt')
          .values({
            tenantId,
            id: attemptId,
            keyId,
            subjectId: actor.key.subjectId,
            leaseId: actor.session.ai.leaseId,
            keyRevision: actor.key.revision,
            requestId: id('req'),
            dedupe,
            fingerprint,
            agentId: actor.grants.agentId ?? null,
            runId: actor.grants.runId ?? null,
            model: request.model,
            provider: request.provider,
            upstreamModel: request.upstreamModel,
            targetId,
            priceLock: JSON.stringify(price),
            routeRevision,
            policyRevision: tenant.revision,
            state: 'admitted',
            admittedAt: now,
            dispatchedAt: null,
            leaseUntil: checked(now + price.route.timeoutMs),
            fence,
            revision: 0,
            inputBound,
            maxOutputTokens,
            ceilingMicros,
            heldMicros,
            settledMicros: null,
            terminalHash: null,
            evidence: null,
            decision: null,
            inputTokens: null,
            outputTokens: null,
            providerRequestId: null,
          })
          .execute()
        if (allocations.length)
          await trx
            .insertInto('aiAllocation')
            .values(
              allocations.map((allocation) => ({
                tenantId,
                attemptId,
                ...allocation,
              }))
            )
            .execute()
        return { id: attemptId, price, fence, maxOutputTokens }
      })
    },
    beforeDispatch(attempt, verifiedInputBound) {
      return context.run('gateway:inference:invoke', async (ctx) => {
        const { tenant, trx, now } = ctx
        const row = await ownIntent(ctx, attempt)
        if (row.state !== 'admitted') deny('attempt_exists')
        if (
          checked(row.leaseUntil) <= now ||
          checked(row.policyRevision) !== tenant.revision
        )
          deny('attempt_fenced')
        const price: PriceLock = JSON.parse(row.priceLock)
        if (verifiedInputBound !== undefined) {
          if (
            !Number.isSafeInteger(verifiedInputBound) ||
            verifiedInputBound < 0 ||
            verifiedInputBound > row.inputBound
          )
            deny('invalid_request')
        } else if (
          checked(row.heldMicros) > 0 ||
          row.inputBound < price.route.maxInputTokens
        ) {
          deny('invalid_request')
        }
        await trx
          .updateTable('aiAttempt')
          .set({ state: 'dispatched', dispatchedAt: now })
          .where('tenantId', '=', tenant.id)
          .where('id', '=', row.id)
          .where('state', '=', 'admitted')
          .returning('id')
          .executeTakeFirstOrThrow()
      })
    },
    async commit(attempt, raw) {
      const parsed = EvidenceSchema.safeParse(raw)
      const hash = await digest(raw)
      return context.finish(async (ctx) => {
        const row = await ownIntent(ctx, attempt)
        if (row.terminalHash) {
          if (row.terminalHash !== hash || !row.decision)
            deny('idempotency_conflict')
          return JSON.parse(row.decision) as CostDecision
        }
        if (parsed.data?.dispatched && row.state !== 'dispatched')
          deny('attempt_fenced')
        const evidence: Evidence = parsed.success
          ? parsed.data
          : {
              outcome: 'unresolved',
              dispatched: row.state === 'dispatched',
              error: 'invalid_usage',
            }
        return record(ctx, row, evidence, hash)
      })
    },
  }
}
