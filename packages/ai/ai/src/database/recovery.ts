import {
  GatewayAccessDeniedError,
  RevisionConflictError,
  GatewayResourceNotFoundError,
  AttemptFencedError,
  InvalidGatewayRequestError,
  AccountingUnavailableError,
} from './errors.js'
import { z } from 'zod'
import { identifier, type PriceLock } from '../catalog.js'
import { EvidenceSchema, priceAttempt, type Evidence } from '../pricing.js'
import {
  PageSchema,
  page,
  positive,
  revisionCommand,
  reason,
  revision,
} from './contracts.js'
import { record } from './accounting.js'
import { type Intent } from './events.js'
import {
  checked,
  command,
  digest,
  ownerOnly,
  type Context,
  type AccountContext,
} from './store.js'
import { historicalModels, requireDeliveryAdmin } from './policies.js'

const SweepSchema = PageSchema.pick({ limit: true })
export const ReconcileAttemptSchema = z.strictObject({
  ...revisionCommand,
  action: z.enum(['settle', 'adjust', 'write_off']),
  reason,
  evidenceRef: identifier,
  evidence: EvidenceSchema.optional(),
})
export const ResolutionReceiptSchema = z.strictObject({
  id: identifier,
  revision: positive,
  providerCostMicros: revision.nullable(),
})
export const UnresolvedSchema = z.strictObject({
  id: identifier,
  keyId: identifier,
  subjectId: identifier,
  revision: positive,
  provider: identifier,
  model: identifier,
  admittedAt: revision,
  heldMicros: revision,
  providerRequestId: z.string().nullable(),
  reason: z.string(),
})
export const UnresolvedPageSchema = z.strictObject({
  items: z.array(UnresolvedSchema),
  next: identifier.nullable(),
})

async function candidates(ctx: Context) {
  ownerOnly(ctx)
  const { trx, tenant } = ctx
  const allowed = await historicalModels(ctx)
  const query = trx
    .selectFrom('aiAttempt')
    .selectAll()
    .where('tenantId', '=', tenant.id)
  return allowed === null
    ? query
    : allowed.length
      ? query.where('model', 'in', allowed)
      : query.where('model', '=', '')
}

// The tenant guard is held through this fence and the event + outbox commit.
// No external call or provider retry occurs in a sweep or an adjustment.
async function fence(ctx: Context, row: Intent) {
  const next = await ctx.trx
    .updateTable('aiAttempt')
    .set({ fence: row.fence + 1 })
    .where('tenantId', '=', ctx.tenant.id)
    .where('id', '=', row.id)
    .where('fence', '=', row.fence)
    .where('revision', '=', row.revision)
    .returningAll()
    .executeTakeFirst()
  if (!next) throw new AttemptFencedError()
  return next
}
export function recovery(context: AccountContext) {
  return {
    /** Bounded fields for host health checks. Report delivery failures separately from WebhookService. */
    accountingHealth() {
      return context.run('gateway:usage:reconcile', async (ctx) => {
        await requireDeliveryAdmin(ctx)
        if (
          !ctx.actor.session.scopes.includes('gateway:delivery:manage') ||
          !ctx.actor.grants.scopes.includes('gateway:delivery:manage')
        )
          throw new GatewayAccessDeniedError()
        const { trx, tenant, now } = ctx
        const work = await trx
          .selectFrom('aiAttempt')
          .where('tenantId', '=', tenant.id)
          .where('state', 'in', ['admitted', 'dispatched', 'unresolved'])
          .select((eb) => [
            eb.fn
              .countAll()
              .filterWhere('state', '=', 'unresolved')
              .as('unresolved'),
            eb.fn
              .min('admittedAt')
              .filterWhere('state', '=', 'unresolved')
              .as('oldest'),
            eb.fn
              .countAll()
              .filterWhere('state', '!=', 'unresolved')
              .filterWhere('leaseUntil', '<=', now)
              .as('expired'),
            eb.fn.sum('heldMicros').as('held'),
          ])
          .executeTakeFirstOrThrow()
        const jobs = await trx
          .selectFrom('aiPublication')
          .where('tenantId', '=', tenant.id)
          .where('state', 'in', ['pending', 'leased', 'quarantined'])
          .select((eb) => [
            eb.fn
              .countAll()
              .filterWhere('state', '=', 'quarantined')
              .as('quarantined'),
            eb.fn
              .countAll()
              .filterWhere('state', '!=', 'quarantined')
              .as('pending'),
          ])
          .executeTakeFirstOrThrow()
        const budgets = await trx
          .selectFrom('aiBudget')
          .where('tenantId', '=', tenant.id)
          .where('state', '=', 'suspended')
          .select((eb) => eb.fn.countAll().as('total'))
          .executeTakeFirstOrThrow()
        return {
          position: tenant.position,
          asOf: now,
          unresolved: checked(work.unresolved),
          oldestUnresolvedMs:
            work.oldest === null
              ? null
              : Math.max(0, now - checked(work.oldest)),
          expired: checked(work.expired),
          heldMicros: checked(work.held ?? 0),
          pendingPublications: checked(jobs.pending),
          quarantinedPublications: checked(jobs.quarantined),
          suspendedBudgets: checked(budgets.total),
        }
      })
    },
    sweepExpired(data: z.input<typeof SweepSchema>) {
      const { limit } = SweepSchema.parse(data)
      return context.run('gateway:usage:reconcile', async (ctx) => {
        const { trx, tenant, now } = ctx
        const query = await candidates(ctx)
        const rows = await query
          .where('state', 'in', ['admitted', 'dispatched'])
          .where('leaseUntil', '<=', now)
          .orderBy('leaseUntil')
          .orderBy('id')
          .limit(limit)
          .execute()
        let released = 0,
          unresolved = 0
        for (const row of rows) {
          const intent = await fence(ctx, row)
          const dispatched = row.state === 'dispatched'
          const evidence: Evidence = {
            outcome: dispatched ? 'unresolved' : 'failed',
            dispatched,
          }
          await record(ctx, intent, evidence, await digest(evidence))
          if (dispatched) unresolved++
          else released++
        }
        const expired = trx
          .selectFrom('aiCursor')
          .select('id')
          .where('tenantId', '=', tenant.id)
          .where('expiresAt', '<=', now)
          .limit(limit)
        await trx
          .deleteFrom('aiCursor')
          .where('tenantId', '=', tenant.id)
          .where('id', 'in', expired)
          .execute()
        return { released, unresolved }
      })
    },
    listUnresolvedAttempts(data: z.input<typeof PageSchema>) {
      const { after, limit } = PageSchema.parse(data)
      return context.run('gateway:usage:reconcile', async (ctx) => {
        let query = (await candidates(ctx)).where('state', '=', 'unresolved')
        if (after) query = query.where('id', '>', after)
        const rows = await query
          .orderBy('id')
          .limit(limit + 1)
          .execute()
        return page(
          rows.map((r) =>
            UnresolvedSchema.parse({
              id: r.id,
              keyId: r.keyId,
              subjectId: r.subjectId,
              revision: r.revision,
              provider: r.provider,
              model: r.model,
              admittedAt: checked(r.admittedAt),
              heldMicros: checked(r.heldMicros),
              providerRequestId: r.providerRequestId,
              reason: JSON.parse(r.decision!).reason,
            })
          ),
          limit
        )
      })
    },
    reconcileAttempt(data: z.input<typeof ReconcileAttemptSchema>) {
      const input = ReconcileAttemptSchema.parse(data)
      return command(
        context,
        'gateway:usage:reconcile',
        'reconcileAttempt',
        input,
        async (ctx) => {
          const { id, action, expectedRevision, reason, evidenceRef } = input
          const current = await (
            await candidates(ctx)
          )
            .where('id', '=', id)
            .executeTakeFirst()
          if (!current) throw new GatewayResourceNotFoundError()
          if (
            current.revision !== expectedRevision ||
            current.state !== (action === 'adjust' ? 'settled' : 'unresolved')
          )
            throw new RevisionConflictError()
          const intent = await fence(ctx, current)
          const revision = intent.revision + 1
          if (action === 'write_off') {
            if (input.evidence) throw new InvalidGatewayRequestError()
            const evidence = EvidenceSchema.parse(JSON.parse(current.evidence!))
            await record(ctx, intent, evidence, await digest(input), {
              action,
              reason,
              evidenceRef,
            })
            return { id, revision, providerCostMicros: null }
          }
          const evidence = input.evidence
          if (
            !evidence?.dispatched ||
            (current.providerRequestId &&
              evidence.providerRequestId !== current.providerRequestId)
          )
            throw new InvalidGatewayRequestError()
          const price: PriceLock = JSON.parse(current.priceLock)
          const decision = priceAttempt(price, evidence)
          if (decision.status !== 'settled')
            throw new InvalidGatewayRequestError()
          const { providerCostMicros } = decision
          const resolution = { action, reason, evidenceRef }
          if (action === 'adjust') {
            const original = await ctx.trx
              .selectFrom('aiEvent')
              .select('id')
              .where('tenantId', '=', ctx.tenant.id)
              .where('attemptId', '=', id)
              .where('type', '=', 'usage.settled')
              .executeTakeFirst()
            if (!original) throw new AccountingUnavailableError()
            const deltaMicros =
              providerCostMicros - checked(current.settledMicros)
            if (
              deltaMicros === 0 &&
              (await digest(evidence)) ===
                (await digest(JSON.parse(current.evidence!)))
            )
              throw new InvalidGatewayRequestError()
            await record(ctx, intent, evidence, await digest(input), {
              ...resolution,
              settlementId: original.id,
              deltaMicros,
            })
          } else {
            await record(ctx, intent, evidence, await digest(input), resolution)
          }
          return { id, revision, providerCostMicros }
        },
        {
          authorizeReplay: async (ctx) => {
            const visible = await (
              await candidates(ctx)
            )
              .where('id', '=', input.id)
              .executeTakeFirst()
            if (!visible) throw new GatewayResourceNotFoundError()
          },
        }
      )
    },
  }
}
