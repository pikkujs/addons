import {
  GatewayAccessDeniedError,
  RevisionConflictError,
  GatewayResourceNotFoundError,
  InvalidGatewayRequestError,
} from './errors.js'
import { z } from 'zod'
import type { GatewayTables } from '../../db/tables.js'
import { identifier } from '../catalog.js'
import {
  BudgetRuleSchema,
  ByIdSchema,
  PageSchema,
  page,
  idempotencyKey,
  positive,
  reason,
  revision,
  revisionCommand,
  type Grants,
} from './contracts.js'
import {
  command,
  ownerOnly,
  type Context,
  type AccountContext,
} from './store.js'

export const ApplyPolicySchema = z.strictObject({
  externalId: identifier,
  subject: identifier,
  allowModels: z.array(identifier).max(128).optional(),
  budgets: z.array(BudgetRuleSchema.omit({ subjectId: true })).max(64),
  expectedRevision: revision,
  idempotencyKey,
  reason: reason.optional(),
})
export const RetireBudgetSchema = z.strictObject({ ...revisionCommand, reason })
export const UpdateBudgetSchema = z.strictObject({
  ...revisionCommand,
  rule: BudgetRuleSchema,
})
export const BudgetDetailsSchema = z.strictObject({
  id: identifier,
  policyId: identifier.nullable(),
  revision: positive,
  state: z.enum(['active', 'retired', 'suspended']),
  rule: BudgetRuleSchema,
})

export async function requireActivePolicies(
  { trx, tenant }: Context,
  grants: Grants
) {
  const active = await trx
    .selectFrom('aiPolicy')
    .select(['subjectId', 'allowModels'])
    .where('tenantId', '=', tenant.id)
    .where('subjectId', 'in', grants.subjects)
    .execute()
  const bound = new Set(active.map((row) => row.subjectId))
  if (grants.requirePolicies.some((subject) => !bound.has(subject)))
    throw new GatewayAccessDeniedError()
  const allowLists = active.flatMap((row) =>
    row.allowModels === null
      ? []
      : [z.array(identifier).parse(JSON.parse(row.allowModels))]
  )
  if (grants.allowModels !== null) allowLists.push(grants.allowModels)
  return allowLists.length
    ? allowLists[0]!.filter((model) =>
        allowLists.every((allow) => allow.includes(model))
      )
    : null
}

// Tenant provisioning can recover previously admitted calls even after all inference
// is disabled. This never changes the model list used for new admissions.
export async function historicalModels(ctx: Context) {
  return ctx.actor.key.issuerId === null && ctx.actor.grants.owner
    ? null
    : requireActivePolicies(ctx, ctx.actor.grants)
}

// Subscriptions cover a full tenant. A bounded export grant must not fan out all models.
export async function requireDeliveryAdmin(ctx: Context) {
  ownerOnly(ctx)
  if ((await historicalModels(ctx)) !== null)
    throw new GatewayAccessDeniedError()
}

function details(row: GatewayTables['aiBudget']) {
  return BudgetDetailsSchema.parse({
    id: row.id,
    revision: row.revision,
    state: row.state,
    policyId: row.policyId,
    rule: JSON.parse(row.rule),
  })
}

async function current(ctx: Context, id: string, expectedRevision?: number) {
  const budget = await ctx.trx
    .selectFrom('aiBudget')
    .selectAll()
    .where('tenantId', '=', ctx.tenant.id)
    .where('id', '=', id)
    .executeTakeFirst()
  if (!budget) throw new GatewayResourceNotFoundError()
  const rule = BudgetRuleSchema.parse(JSON.parse(budget.rule))
  if (!ctx.actor.grants.owner && rule.keyId !== ctx.actor.key.id)
    throw new GatewayAccessDeniedError()
  if (
    expectedRevision !== undefined &&
    (budget.policyId !== null ||
      budget.state === 'retired' ||
      budget.revision !== expectedRevision)
  )
    throw new RevisionConflictError()
  return budget
}

export function policies(context: AccountContext) {
  return {
    listBudgets(data: z.input<typeof PageSchema>) {
      const input = PageSchema.parse(data)
      return context.run('gateway:budgets:read', async (ctx) => {
        ownerOnly(ctx)
        let query = ctx.trx
          .selectFrom('aiBudget')
          .selectAll()
          .where('tenantId', '=', ctx.tenant.id)
        if (input.after) query = query.where('id', '>', input.after)
        const rows = await query
          .orderBy('id')
          .limit(input.limit + 1)
          .execute()
        return page(rows.map(details), input.limit)
      })
    },
    getBudget(data: z.input<typeof ByIdSchema>) {
      const input = ByIdSchema.parse(data)
      return context.run('gateway:budgets:read', async (ctx) =>
        details(await current(ctx, input.id))
      )
    },
    updateBudget(data: z.input<typeof UpdateBudgetSchema>) {
      const input = UpdateBudgetSchema.parse(data)
      return command(
        context,
        'gateway:budgets:manage',
        'updateBudget',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          if (input.id !== input.rule.id) throw new InvalidGatewayRequestError()
          const row = await current(ctx, input.id, input.expectedRevision)
          const revision = row.revision + 1
          await ctx.trx
            .updateTable('aiBudget')
            .set({
              revision,
              rule: JSON.stringify(input.rule),
            })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', input.id)
            .execute()
          return { id: input.id, revision }
        }
      )
    },
    retireBudget(data: z.input<typeof RetireBudgetSchema>) {
      const input = RetireBudgetSchema.parse(data)
      return command(
        context,
        'gateway:budgets:manage',
        'retireBudget',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const row = await current(ctx, input.id, input.expectedRevision)
          const revision = row.revision + 1
          await ctx.trx
            .updateTable('aiBudget')
            .set({ state: 'retired', revision })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', input.id)
            .execute()
          return { id: input.id, revision }
        }
      )
    },
    applyPolicy(data: z.input<typeof ApplyPolicySchema>) {
      const input = ApplyPolicySchema.parse(data)
      return command(
        context,
        'gateway:policies:manage',
        'applyPolicy',
        input,
        async (ctx) => {
          ownerOnly(ctx)
          const { trx, tenant } = ctx
          const tenantId = tenant.id
          const { externalId: id, subject: subjectId, budgets } = input
          const policy = await trx
            .selectFrom('aiPolicy')
            .selectAll()
            .where('tenantId', '=', tenantId)
            .where('id', '=', id)
            .executeTakeFirst()
          if (
            (policy?.revision ?? 0) !== input.expectedRevision ||
            (policy && policy.subjectId !== subjectId)
          )
            throw new RevisionConflictError()
          const ids = budgets.map((rule) => rule.id)
          if (new Set(ids).size !== ids.length)
            throw new InvalidGatewayRequestError()
          const revision = input.expectedRevision + 1
          const allowModels =
            input.allowModels === undefined
              ? null
              : JSON.stringify(input.allowModels)
          await trx
            .insertInto('aiSubject')
            .values({ tenantId, id: subjectId, createdAt: ctx.now })
            .onConflict((oc) => oc.columns(['tenantId', 'id']).doNothing())
            .execute()
          await trx
            .insertInto('aiPolicy')
            .values({ tenantId, id, subjectId, revision, allowModels })
            .onConflict((oc) =>
              oc
                .columns(['tenantId', 'id'])
                .doUpdateSet({ revision, allowModels })
            )
            .execute()

          let stale = trx
            .updateTable('aiBudget')
            .set((eb) => ({
              state: 'retired',
              revision: eb('revision', '+', 1),
            }))
            .where('tenantId', '=', tenantId)
            .where('policyId', '=', id)
            .where('state', '!=', 'retired')
          if (ids.length) stale = stale.where('id', 'not in', ids)
          await stale.execute()
          const existing = ids.length
            ? await trx
                .selectFrom('aiBudget')
                .select(['id', 'revision', 'policyId', 'state'])
                .where('tenantId', '=', tenantId)
                .where('id', 'in', ids)
                .execute()
            : []
          const known = new Map(existing.map((row) => [row.id, row]))
          for (const entry of budgets) {
            const row = known.get(entry.id)
            if (row && row.policyId !== id) throw new RevisionConflictError()
            const rule = JSON.stringify({ ...entry, subjectId })
            const next = {
              revision: (row?.revision ?? 0) + 1,
              state: row?.state === 'suspended' ? 'suspended' : 'active',
              rule,
            }
            await trx
              .insertInto('aiBudget')
              .values({ tenantId, id: entry.id, policyId: id, ...next })
              .onConflict((oc) =>
                oc.columns(['tenantId', 'id']).doUpdateSet(next)
              )
              .execute()
          }
          return { id, revision, etag: '"' + revision + '"' }
        }
      )
    },
  }
}
