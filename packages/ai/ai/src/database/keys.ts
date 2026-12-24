import {
  GatewayAccessDeniedError,
  RevisionConflictError,
  GatewayResourceNotFoundError,
  InvalidGatewayRequestError,
} from './errors.js'
import { verifyDelegation, within, subset, cappedIssuer } from './delegation.js'
import { z } from 'zod'
import type { GatewayTables } from '../../db/tables.js'
import { identifier } from '../catalog.js'
import {
  PageSchema,
  ByIdSchema,
  reason,
  revisionCommand,
  page,
  idempotencyKey,
  positive,
  parallelism,
  GrantsSchema,
  ScopeSchema,
  type Grants,
  type GatewayScope,
} from './contracts.js'
import {
  checked,
  command,
  id,
  issue,
  ownerOnly,
  type Context,
  type AccountContext,
} from './store.js'
import { requireActivePolicies } from './policies.js'

export const CreateKeySchema = z.strictObject({
  externalId: identifier,
  idempotencyKey,
  subjects: z.array(identifier).min(1).max(63),
  allowModels: z.array(identifier).max(128).nullable(),
  scopes: z.array(ScopeSchema).max(16),
  expiresAt: positive.optional(),
  maxConcurrent: parallelism.default(4),
  authority: z.enum(['self', 'tenant']).default('self'),
  agentId: identifier.optional(),
  runId: identifier.optional(),
  requirePolicies: z.array(identifier).max(63).default([]),
  reason: reason.optional(),
})
export const RotateKeySchema = z.strictObject({
  ...revisionCommand,
  overlapMs: z.number().int().min(0).max(300000).default(0),
})
export const UpdateKeySchema = z.strictObject({
  ...revisionCommand,
  state: z.enum(['active', 'blocked']).optional(),
  scopes: z.array(ScopeSchema).max(16).optional(),
  allowModels: z.array(identifier).max(128).nullable().optional(),
  maxConcurrent: parallelism.optional(),
  expiresAt: positive.optional(),
})
export const RevokeKeySchema = z.strictObject({ ...revisionCommand, reason })
export const KeyStateSchema = z.enum(['active', 'blocked', 'revoked'])
export const KeyReceiptSchema = z.strictObject({
  id: identifier,
  state: KeyStateSchema,
  revision: positive,
})
export const IssueReceiptSchema = KeyReceiptSchema.extend({
  secret: z.string().optional(),
})
export const KeyDetailsSchema = KeyReceiptSchema.extend({
  externalId: identifier,
  createdAt: positive,
  expiresAt: positive.nullable(),
  subjects: z.array(identifier),
  requirePolicies: z.array(identifier),
  allowModels: z.array(identifier).nullable(),
  scopes: z.array(ScopeSchema),
  maxConcurrent: parallelism,
  agentId: identifier.optional(),
  runId: identifier.optional(),
  authority: z.enum(['self', 'tenant']),
})
type Receipt = z.output<typeof IssueReceiptSchema>
type KeyRow = GatewayTables['aiKey']
const receipt = (row: KeyRow): z.output<typeof KeyReceiptSchema> => ({
  id: row.id,
  state: KeyStateSchema.parse(row.state),
  revision: row.revision,
})
const safeReceipt = ({ id, state, revision }: Receipt): Receipt => ({
  id,
  state,
  revision,
})
function details(row: KeyRow) {
  const {
    owner,
    delegatedBy: _ancestors,
    ...grants
  } = GrantsSchema.parse(JSON.parse(row.grants))
  return KeyDetailsSchema.parse({
    ...receipt(row),
    ...grants,
    externalId: row.externalId,
    authority: owner ? 'tenant' : 'self',
    createdAt: checked(row.createdAt),
    expiresAt: row.expiresAt === null ? null : checked(row.expiresAt),
  })
}
const unique = <T>(values: T[]) => new Set(values).size === values.length
/** Narrow delegation is monotonic. Only the local bootstrap principal grants tenant-wide authority. */
async function validateGrants(
  ctx: Context,
  grants: Grants,
  expiresAt: number | null
) {
  const { actor, now } = ctx
  if (
    (expiresAt !== null && expiresAt <= now) ||
    !unique(grants.subjects) ||
    !unique(grants.scopes) ||
    !unique(grants.requirePolicies) ||
    !subset(grants.requirePolicies, grants.subjects) ||
    (grants.runId && !grants.agentId)
  )
    throw new InvalidGatewayRequestError()
  if (!subset(grants.scopes, actor.session.scopes))
    throw new GatewayAccessDeniedError()
  if (
    actor.key.issuerId !== null &&
    (!within(actor.key, grants, expiresAt) ||
      (await cappedIssuer(ctx.trx, ctx.tenant.id, [actor.key.id])))
  )
    throw new GatewayAccessDeniedError()
  await verifyDelegation(ctx.trx, ctx.tenant.id, grants, expiresAt, now)
  await requireActivePolicies(ctx, grants)
}

async function member(ctx: Context, id: string, expectedRevision?: number) {
  const { actor, trx, tenant } = ctx
  const key = await trx
    .selectFrom('aiKey')
    .selectAll()
    .where('tenantId', '=', tenant.id)
    .where('id', '=', id)
    .executeTakeFirst()
  if (!key) throw new GatewayResourceNotFoundError()
  const bootstrap = actor.key.issuerId === null
  if (!bootstrap && !actor.grants.owner && key.issuerId !== actor.key.id)
    throw new GatewayAccessDeniedError()
  if (expectedRevision !== undefined) {
    if (
      key.issuerId === null ||
      (!bootstrap && GrantsSchema.parse(JSON.parse(key.grants)).owner)
    )
      throw new GatewayAccessDeniedError()
    if (key.revision !== expectedRevision || key.state === 'revoked')
      throw new RevisionConflictError()
  }
  return key
}

export function keys(context: AccountContext) {
  return {
    listKeys(data: z.input<typeof PageSchema>) {
      const input = PageSchema.parse(data)
      return context.run('gateway:keys:read', async (ctx) => {
        ownerOnly(ctx)
        let query = ctx.trx
          .selectFrom('aiKey')
          .selectAll()
          .where('tenantId', '=', ctx.tenant.id)
        if (input.after) query = query.where('id', '>', input.after)
        const keys = await query
          .orderBy('id')
          .limit(input.limit + 1)
          .execute()
        return page(keys.map(details), input.limit)
      })
    },
    getKey(data: z.input<typeof ByIdSchema>) {
      const input = ByIdSchema.parse(data)
      return context.run('gateway:keys:read', async (ctx) =>
        details(await member(ctx, input.id))
      )
    },
    createKey(
      data: Omit<z.input<typeof CreateKeySchema>, 'scopes'> & {
        scopes: readonly GatewayScope[]
      }
    ) {
      const input = CreateKeySchema.parse(data)
      return command<Receipt>(
        context,
        'gateway:keys:issue',
        'createKey',
        input,
        async (ctx) => {
          const { trx, tenant, actor, now } = ctx
          const tenantId = tenant.id
          const subjects = [...input.subjects, 'tenant']
          const subjectId = subjects[0]!
          const grants = GrantsSchema.parse({
            subjects,
            scopes: input.scopes,
            allowModels: input.allowModels,
            maxConcurrent: input.maxConcurrent,
            owner: input.authority === 'tenant',
            agentId: input.agentId,
            runId: input.runId,
            requirePolicies: input.requirePolicies,
            delegatedBy:
              actor.key.issuerId === null
                ? []
                : [...actor.grants.delegatedBy, actor.key.id],
          })
          await validateGrants(ctx, grants, input.expiresAt ?? null)
          const existing = await trx
            .selectFrom('aiKey')
            .select('id')
            .where('tenantId', '=', tenantId)
            .where('externalId', '=', input.externalId)
            .executeTakeFirst()
          if (existing) throw new RevisionConflictError()
          const keyId = id('key')
          await trx
            .insertInto('aiSubject')
            .values(subjects.map((id) => ({ tenantId, id, createdAt: now })))
            .onConflict((oc) => oc.columns(['tenantId', 'id']).doNothing())
            .execute()
          const { token, leaseId } = await issue(
            trx,
            tenantId,
            keyId,
            subjectId,
            now
          )
          await trx
            .insertInto('aiKey')
            .values({
              id: keyId,
              issuerId: actor.key.id,
              externalId: input.externalId,
              tenantId,
              leaseId,
              revision: 1,
              subjectId,
              grants: JSON.stringify(grants),
              state: 'active',
              createdAt: now,
              expiresAt: input.expiresAt ?? null,
            })
            .execute()
          await trx
            .insertInto('aiMember')
            .values(
              subjects.map((subjectId) => ({ tenantId, keyId, subjectId }))
            )
            .execute()
          return { id: keyId, revision: 1, secret: token, state: 'active' }
        },
        { safe: safeReceipt }
      )
    },
    rotateKey(data: z.input<typeof RotateKeySchema>) {
      const input = RotateKeySchema.parse(data)
      return command<Receipt>(
        context,
        'gateway:keys:issue',
        'rotateKey',
        input,
        async (ctx) => {
          const { trx, tenant, now, actor } = ctx
          const key = await member(ctx, input.id, input.expectedRevision)
          if (actor.key.issuerId !== null && key.issuerId !== actor.key.id)
            throw new GatewayAccessDeniedError()
          if (
            key.state !== 'active' ||
            (key.expiresAt !== null && checked(key.expiresAt) <= now)
          )
            throw new RevisionConflictError()
          const tenantId = tenant.id
          await validateGrants(
            ctx,
            GrantsSchema.parse(JSON.parse(key.grants)),
            key.expiresAt === null ? null : checked(key.expiresAt)
          )
          // Only the most recent prior lease may overlap. Older leases end immediately.
          await trx
            .updateTable('aiLease')
            .set({ revokedAt: now })
            .where('tenantId', '=', tenantId)
            .where('keyId', '=', key.id)
            .where('revokedAt', '>', now)
            .execute()
          await trx
            .updateTable('aiLease')
            .set({ revokedAt: checked(now + input.overlapMs) })
            .where('tenantId', '=', tenantId)
            .where('id', '=', key.leaseId)
            .execute()
          const { token, leaseId } = await issue(
            trx,
            tenantId,
            key.id,
            key.subjectId,
            now
          )
          const revision = key.revision + 1
          await trx
            .updateTable('aiKey')
            .set({ leaseId, revision })
            .where('tenantId', '=', tenantId)
            .where('id', '=', key.id)
            .execute()
          return { id: key.id, state: 'active', revision, secret: token }
        },
        { safe: safeReceipt }
      )
    },
    updateKey(data: z.input<typeof UpdateKeySchema>) {
      const input = UpdateKeySchema.parse(data)
      return command(
        context,
        'gateway:keys:manage',
        'updateKey',
        input,
        async (ctx) => {
          const key = await member(ctx, input.id, input.expectedRevision)
          const grants = GrantsSchema.parse(JSON.parse(key.grants))
          if (input.scopes !== undefined) grants.scopes = input.scopes
          if (input.maxConcurrent !== undefined)
            grants.maxConcurrent = input.maxConcurrent
          if (input.allowModels !== undefined)
            grants.allowModels = input.allowModels
          const expiresAt =
            input.expiresAt ??
            (key.expiresAt === null ? null : checked(key.expiresAt))
          await validateGrants(ctx, grants, expiresAt)
          const updated = await ctx.trx
            .updateTable('aiKey')
            .set({
              revision: key.revision + 1,
              state: input.state ?? key.state,
              grants: JSON.stringify(grants),
              expiresAt,
            })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', key.id)
            .returningAll()
            .executeTakeFirstOrThrow()
          return receipt(updated)
        }
      )
    },
    revokeKey(data: z.input<typeof RevokeKeySchema>) {
      const input = RevokeKeySchema.parse(data)
      return command(
        context,
        'gateway:keys:manage',
        'revokeKey',
        input,
        async (ctx) => {
          const key = await member(ctx, input.id, input.expectedRevision)
          const updated = await ctx.trx
            .updateTable('aiKey')
            .set({ revision: key.revision + 1, state: 'revoked' })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', key.id)
            .returningAll()
            .executeTakeFirstOrThrow()
          await ctx.trx
            .updateTable('aiLease')
            .set({ revokedAt: ctx.now })
            .where('tenantId', '=', ctx.tenant.id)
            .where('keyId', '=', key.id)
            .where((eb) =>
              eb.or([
                eb('revokedAt', 'is', null),
                eb('revokedAt', '>', ctx.now),
              ])
            )
            .execute()
          return receipt(updated)
        }
      )
    },
  }
}
