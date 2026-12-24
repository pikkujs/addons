import {
  InvalidKeyError,
  GatewayAccessDeniedError,
  WriterFencedError,
  IncompatibleSchemaError,
  RevisionConflictError,
  IdempotencyConflictError,
  InvalidGatewayRequestError,
  AccountingUnavailableError,
} from './errors.js'
import { verifyDelegation } from './delegation.js'
import { sql, type Kysely, type Transaction } from 'kysely'
import type { GatewayTables } from '../../db/tables.js'
import { asInteger } from '../money.js'
import { identifier } from '../catalog.js'
import {
  GrantsSchema,
  type Grants,
  type GatewayScope,
  type GatewaySession,
  type Installation,
} from './contracts.js'

export type DB = Kysely<GatewayTables>
export type Tx = Transaction<GatewayTables>
export type Tenant = GatewayTables['aiTenant']
export type Actor = {
  key: GatewayTables['aiKey']
  grants: Grants
  session: GatewaySession
}
export type Context = {
  trx: Tx
  tenant: Tenant
  now: number
  actor: Actor
  routeAvailable?: Installation['routeAvailable']
}
export type AccountContext = {
  session: GatewaySession
  run: <T>(
    scope: GatewayScope,
    operation: (ctx: Context) => Promise<T>
  ) => Promise<T>
  finish: <T>(operation: (ctx: Context) => Promise<T>) => Promise<T>
}
export const schemaVersion = 1
export const id = (prefix: string) => prefix + '_' + crypto.randomUUID()
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
export const newToken = () =>
  'pkai_' + hex(crypto.getRandomValues(new Uint8Array(32)))

// Canonicalize only validated data. A prompt or a raw command is never used as a storage key.
export async function digest(data: unknown) {
  const json = JSON.stringify(data, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        )
      : v
  )
  return hex(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json))
    )
  )
}

export function checked(value: unknown) {
  if (typeof value === 'string' && !/^[0-9]+$/.test(value))
    throw new AccountingUnavailableError()
  if (!['number', 'string', 'bigint'].includes(typeof value))
    throw new AccountingUnavailableError()
  return asInteger(Number(value))
}

export async function timestamp(trx: Tx, installation: Installation) {
  if (installation.now) return checked(installation.now())
  const engine = trx.getExecutor().adapter
  if (!engine.supportsReturning) throw new AccountingUnavailableError()
  const query = engine.supportsTransactionalDdl
    ? sql<{
        ms: number
      }>`select floor(extract(epoch from clock_timestamp())*1000)::bigint as ms`
    : sql<{ ms: number }>`select round(unixepoch('subsec')*1000) as ms`
  return checked((await query.execute(trx)).rows[0]?.ms)
}

/**
 * Acquire the tenant policy guard before reading mutable state. This is the first
 * statement of a write transaction, so SQLite starts as a writer. PostgreSQL
 * holds the tenant row through commit. The same guard orders publication.
 */
export async function guard(
  trx: Tx,
  installation: Installation,
  tenantId: string
) {
  const q = trx.selectFrom('aiTenant').selectAll().where('id', '=', tenantId)
  const tenant = trx.getExecutor().adapter.supportsTransactionalDdl
    ? await q.forUpdate().executeTakeFirst()
    : await trx
        .updateTable('aiTenant')
        .set((eb) => ({ revision: eb.ref('revision') }))
        .where('id', '=', tenantId)
        .returningAll()
        .executeTakeFirst()
  if (
    !tenant ||
    tenant.installationId !== installation.installationId ||
    tenant.writerId !== installation.writerId
  )
    throw new WriterFencedError()
  if (tenant.schemaVersion !== schemaVersion)
    throw new IncompatibleSchemaError()
  tenant.position = checked(tenant.position)
  tenant.revision = checked(tenant.revision)
  return { tenant, now: await timestamp(trx, installation) }
}

export async function activeLease(
  trx: Tx,
  key: GatewayTables['aiKey'],
  leaseId: string,
  now: number
) {
  if (key.leaseId === leaseId) return true
  const previous = await trx
    .selectFrom('aiLease')
    .select('revokedAt')
    .where('tenantId', '=', key.tenantId)
    .where('keyId', '=', key.id)
    .where('id', '=', leaseId)
    .where('revokedAt', '>', now)
    .executeTakeFirst()
  return !!previous
}

export async function verify(
  trx: Tx,
  tenant: Tenant,
  now: number,
  session: GatewaySession,
  scope: GatewayScope | undefined
) {
  const { tenantId, keyId, subjectId, leaseId, keyRevision } = session.ai
  if (tenant.id !== tenantId || session.userId !== subjectId)
    throw new InvalidKeyError()
  const key = await trx
    .selectFrom('aiKey')
    .selectAll()
    .where('tenantId', '=', tenantId)
    .where('id', '=', keyId)
    .where('subjectId', '=', subjectId)
    .executeTakeFirst()
  if (!key) throw new InvalidKeyError()
  const grants = GrantsSchema.parse(JSON.parse(key.grants))
  // A previously dispatched call must still settle if access has since been revoked.
  // No other operation can use this path. Settlement also checks the historical lease and fence.
  if (scope) {
    if (
      tenant.state !== 'active' ||
      key.state !== 'active' ||
      !(await activeLease(trx, key, leaseId, now)) ||
      key.revision !== keyRevision ||
      (key.expiresAt !== null && checked(key.expiresAt) <= now)
    )
      throw new InvalidKeyError()
    await verifyDelegation(
      trx,
      tenantId,
      grants,
      key.expiresAt === null ? null : checked(key.expiresAt),
      now
    )
    if (!grants.scopes.includes(scope) || !session.scopes.includes(scope))
      throw new GatewayAccessDeniedError()
  }
  return { key, session, grants }
}

export function transaction<T>(db: DB, run: (trx: Tx) => Promise<T>) {
  return db.isTransaction ? run(db as Tx) : db.transaction().execute(run)
}

export function scoped(
  db: DB,
  installation: Installation,
  session: GatewaySession
): AccountContext {
  Object.freeze(session.scopes)
  Object.freeze(session)
  const run = <T>(
    scope: GatewayScope | undefined,
    operation: (ctx: Context) => Promise<T>
  ) =>
    transaction(db, async (trx) => {
      const { tenant, now } = await guard(
        trx,
        installation,
        session.ai.tenantId
      )
      const actor = await verify(trx, tenant, now, session, scope)
      return operation({
        tenant,
        actor,
        now,
        trx,
        routeAvailable: installation.routeAvailable,
      })
    })
  return { session, run, finish: (operation) => run(undefined, operation) }
}

export async function issue(
  trx: Tx,
  tenantId: string,
  keyId: string,
  subjectId: string,
  issuedAt: number,
  token = newToken()
) {
  const leaseId = id('lease')
  await trx
    .insertInto('aiLease')
    .values({
      tenantId,
      id: leaseId,
      keyId,
      subjectId,
      issuedAt,
      verifier: await digest(token),
      revokedAt: null,
    })
    .execute()
  return { token, leaseId }
}

/** For the trusted local provisioning path only. Never exposed as an addon function. */
export function bootstrap(db: DB, installation: Installation, grants: Grants) {
  return async (
    input: { tenantId: string; subjectId: string },
    saved?: string
  ) => {
    const tenantId = identifier.parse(input.tenantId)
    const subjectId = identifier.parse(input.subjectId)
    return db.transaction().execute(async (trx) => {
      const now = await timestamp(trx, installation)
      const inserted = await trx
        .insertInto('aiTenant')
        .values({
          id: tenantId,
          installationId: installation.installationId,
          writerId: installation.writerId,
          schemaVersion,
          state: 'active',
          revision: 0,
          position: 0,
          activePriceVersion: null,
          createdAt: now,
        })
        .onConflict((oc) => oc.column('id').doNothing())
        .returning('id')
        .executeTakeFirst()
      if (!inserted) {
        if (saved) return
        throw new RevisionConflictError()
      }
      if (subjectId === 'tenant') throw new InvalidGatewayRequestError()
      await trx
        .insertInto('aiSubject')
        .values(
          [subjectId, 'tenant'].map((id) => ({ tenantId, id, createdAt: now }))
        )
        .execute()
      const keyId = id('key')
      const { token, leaseId } = await issue(
        trx,
        tenantId,
        keyId,
        subjectId,
        now,
        saved
      )
      await trx
        .insertInto('aiKey')
        .values({
          tenantId,
          id: keyId,
          issuerId: null,
          externalId: 'bootstrap',
          subjectId,
          revision: 1,
          leaseId,
          grants: JSON.stringify({
            ...grants,
            subjects: [subjectId, 'tenant'],
          }),
          state: 'active',
          expiresAt: null,
          createdAt: now,
        })
        .execute()
      await trx
        .insertInto('aiMember')
        .values(
          [subjectId, 'tenant'].map((subjectId) => ({
            tenantId,
            keyId,
            subjectId,
          }))
        )
        .execute()
      return { token, keyId }
    })
  }
}

export function ownerOnly({ actor }: Context) {
  if (!actor.grants.owner) throw new GatewayAccessDeniedError()
}

export function command<T>(
  context: AccountContext,
  scope: GatewayScope,
  operation: string,
  input: { idempotencyKey: string; reason?: string },
  mutate: (ctx: Context) => Promise<T>,
  options: {
    safe?: (result: T) => T
    authorizeReplay?: (ctx: Context) => Promise<void>
  } = {}
) {
  return context.run(scope, async (ctx) => {
    const { trx, tenant, actor, now } = ctx
    const tenantId = tenant.id,
      keyId = actor.key.id
    const dedupe = await digest(input.idempotencyKey)
    const identity = await digest({ operation, input })
    const previous = await trx
      .selectFrom('aiCommand')
      .selectAll()
      .where('tenantId', '=', tenantId)
      .where('keyId', '=', keyId)
      .where('dedupe', '=', dedupe)
      .executeTakeFirst()
    if (previous) {
      await options.authorizeReplay?.(ctx)
      if (previous.digest !== identity || previous.operation !== operation)
        throw new IdempotencyConflictError()
      return JSON.parse(previous.result) as T
    }
    const result = await mutate(ctx)
    const revision = checked(tenant.revision + 1)
    await trx
      .updateTable('aiTenant')
      .set({ revision })
      .where('id', '=', tenantId)
      .execute()
    await trx
      .insertInto('aiCommand')
      .values({
        tenantId,
        keyId,
        leaseId: actor.session.ai.leaseId,
        actorId: actor.key.subjectId,
        operation,
        dedupe,
        digest: identity,
        result: JSON.stringify(options.safe ? options.safe(result) : result),
        reason: input.reason ?? null,
        change:
          operation === 'importPrices'
            ? null
            : JSON.stringify({ ...input, idempotencyKey: undefined }),
        revision,
        occurredAt: now,
      })
      .execute()
    return result
  })
}
