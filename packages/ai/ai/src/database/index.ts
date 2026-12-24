import {
  InvalidKeyError,
  GatewayAccessDeniedError,
  RevisionConflictError,
  InvalidGatewayRequestError,
} from './errors.js'
import { z } from 'zod'
import type { Kysely, Transaction } from 'kysely'
import type { GatewayTables } from '../../db/tables.js'
import { verifyDelegation } from './delegation.js'
import { identifier } from '../catalog.js'
import {
  reason,
  idempotencyKey,
  gatewayScopes,
  GrantsSchema,
  type GatewaySession,
  type Installation,
} from './contracts.js'
import { keys } from './keys.js'
import { policies } from './policies.js'
import { discovery } from './discovery.js'
import { management } from './management.js'
import { recovery } from './recovery.js'
import { delivery } from './delivery.js'
import { feed } from './feed.js'
import { writer } from './writer.js'
import { accounting } from './accounting.js'
import {
  bootstrap,
  command,
  ownerOnly,
  newToken,
  checked,
  digest,
  guard,
  scoped,
  activeLease,
  transaction,
  type DB,
} from './store.js'
export type { GatewayTables } from '../../db/tables.js'
export * from './contracts.js'
export * from './errors.js'
export * from './usage-event.js'
export { verifyUsageWebhook, type UsageWebhooks } from './delivery.js'

const Retirement = z.strictObject({
  idempotencyKey,
  reason,
  through: z.number().int().nonnegative(),
})

/** One instance per host database. Use the same writer identity on all active replicas. */
export function createGateway<Host extends GatewayTables>(
  db: Kysely<Host>,
  options: Installation
) {
  if (db.isTransaction) throw new InvalidGatewayRequestError()
  const installation = Object.freeze({ ...options })
  // Kysely 0.29.6 is invariant in its table map. Expose the checked
  // subset only, retaining the host connection, schema and plugins.
  const root = openGateway(db as unknown as DB, installation)
  return {
    ...root,
    /** Share an ownership transaction with a trusted host. Never expose
     * inference or external delivery before the surrounding commit. */
    async manage<T extends GatewayTables>(trx: Transaction<T>, token: string) {
      if (!trx.isTransaction) throw new InvalidGatewayRequestError()
      const host = openGateway(trx as unknown as DB, installation)
      const session = await host.authenticate(token)
      if (!host.isProvisioner(session)) throw new GatewayAccessDeniedError()
      const {
        importPrices,
        activatePrices,
        putRoute,
        createKey,
        updateKey,
        rotateKey,
        revokeKey,
        getKey,
        getRoute,
        listRoutes,
        applyPolicy,
      } = host.forSession(session)
      return {
        session,
        importPrices,
        activatePrices,
        putRoute,
        createKey,
        updateKey,
        rotateKey,
        revokeKey,
        getKey,
        getRoute,
        listRoutes,
        applyPolicy,
        /** Archive the tenant only after the host has consumed every accounting event. */
        retire(raw: z.input<typeof Retirement>) {
          const input = Retirement.parse(raw)
          const context = scoped(trx as unknown as DB, installation, session)
          return command(
            context,
            'gateway:keys:manage',
            'retire',
            input,
            async (ctx) => {
              ownerOnly(ctx)
              const { tenant, trx } = ctx
              if (tenant.position !== input.through)
                throw new RevisionConflictError()
              const open = await trx
                .selectFrom('aiAttempt')
                .select('id')
                .where('tenantId', '=', tenant.id)
                .where('state', 'not in', [
                  'settled',
                  'written_off',
                  'not_dispatched',
                ])
                .executeTakeFirst()
              const pending = await trx
                .selectFrom('aiPublication')
                .select('id')
                .where('tenantId', '=', tenant.id)
                .where('state', 'not in', ['queued', 'cancelled'])
                .executeTakeFirst()
              if (open || pending) throw new RevisionConflictError()
              await trx
                .updateTable('aiTenant')
                .set({ state: 'retired' })
                .where('id', '=', tenant.id)
                .execute()
              return { through: tenant.position }
            }
          )
        },
        async identify(credential: string) {
          const { ai } = await host.authenticate(credential)
          if (ai.tenantId !== session.ai.tenantId)
            throw new GatewayAccessDeniedError()
          return ai
        },
      }
    },
  }
}

function openGateway(db: DB, options: Installation) {
  const installation = Object.freeze({
    ...options,
    installationId: identifier.parse(options.installationId),
    writerId: identifier.parse(options.writerId),
  })
  const sessions = new WeakMap<GatewaySession['ai'], string[] | null>()
  const provisioners = new WeakSet<GatewaySession['ai']>()
  const administrators = new WeakSet<GatewaySession['ai']>()
  async function authenticate(token: string): Promise<GatewaySession> {
    if (typeof token !== 'string' || !/^pkai_[a-f0-9]{64}$/.test(token))
      throw new InvalidKeyError()
    const verifier = await digest(token)
    const lease = await db
      .selectFrom('aiLease')
      .select(['tenantId', 'keyId', 'id', 'subjectId'])
      .where('verifier', '=', verifier)
      .executeTakeFirst()
    if (!lease) throw new InvalidKeyError()
    const { tenantId, keyId, subjectId } = lease
    return transaction(db, async (trx) => {
      const { tenant, now } = await guard(trx, installation, tenantId)
      const key = await trx
        .selectFrom('aiKey')
        .selectAll()
        .where('tenantId', '=', tenantId)
        .where('id', '=', keyId)
        .where('subjectId', '=', subjectId)
        .executeTakeFirst()
      if (
        tenant.state !== 'active' ||
        !key ||
        key.state !== 'active' ||
        !(await activeLease(trx, key, lease.id, now)) ||
        (key.expiresAt !== null && checked(key.expiresAt) <= now)
      )
        throw new InvalidKeyError()
      const grants = GrantsSchema.parse(JSON.parse(key.grants))
      await verifyDelegation(
        trx,
        tenantId,
        grants,
        key.expiresAt === null ? null : checked(key.expiresAt),
        now
      )
      const ai = Object.freeze({
        tenantId,
        keyId,
        leaseId: lease.id,
        subjectId,
        keyRevision: key.revision,
      })
      sessions.set(ai, grants.allowModels)
      if (grants.owner && key.issuerId === null) provisioners.add(ai)
      if (grants.owner) administrators.add(ai)
      const session = { userId: subjectId, ai, scopes: [...grants.scopes] }
      Object.freeze(session.scopes)
      return Object.freeze(session)
    })
  }
  function forSession(session: Partial<GatewaySession> | undefined) {
    if (
      !session?.ai ||
      !sessions.has(session.ai) ||
      session.userId !== session.ai.subjectId ||
      !Array.isArray(session.scopes)
    )
      throw new InvalidKeyError()
    const context = scoped(db, installation, {
      ai: session.ai,
      userId: session.userId,
      scopes: [...session.scopes],
    })
    return {
      session: context.session,
      ...management(context),
      ...keys(context),
      ...policies(context),
      ...discovery(context),
      ...accounting(context),
      ...recovery(context),
      ...feed(context),
      ...delivery(context, installation.webhooks),
    }
  }
  const provision = bootstrap(db, installation, {
    subjects: [],
    owner: true,
    delegatedBy: [],
    requirePolicies: [],
    maxConcurrent: 16,
    allowModels: null,
    scopes: [...gatewayScopes],
  })
  return {
    bootstrap: async (input: { tenantId: string; subjectId: string }) => {
      const created = await provision(input)
      if (!created) throw new RevisionConflictError()
      return created
    },
    /** Local hosts persist one winning secret before the first DB transaction.
     * The keeper must implement atomic get-or-create. A lost, revoked or
     * unrelated secret cannot replace the original owner. */
    async ensureOwner(
      input: { tenantId: string; subjectId: string },
      keep: (candidate: string) => Promise<string>
    ) {
      const tenantId = identifier.parse(input.tenantId)
      const subjectId = identifier.parse(input.subjectId)
      if (subjectId === 'tenant') throw new InvalidGatewayRequestError()
      const saved = await keep(newToken())
      if (typeof saved !== 'string' || !/^pkai_[a-f0-9]{64}$/.test(saved))
        throw new InvalidKeyError()
      await provision({ tenantId, subjectId }, saved)
      const session = await authenticate(saved)
      if (
        !provisioners.has(session.ai) ||
        session.ai.tenantId !== tenantId ||
        session.ai.subjectId !== subjectId
      )
        throw new InvalidKeyError()
      return forSession(session)
    },
    authenticate,
    ...writer(db, installation, authenticate, provisioners),
    forSession,
    isMember(session: Partial<GatewaySession> | undefined) {
      return (
        !!session?.ai &&
        session.userId === session.ai.subjectId &&
        sessions.has(session.ai)
      )
    },
    isProvisioner(session: Partial<GatewaySession> | undefined) {
      return (
        !!session?.ai &&
        session.userId === session.ai.subjectId &&
        provisioners.has(session.ai)
      )
    },
    isAdministrator(session: Partial<GatewaySession> | undefined) {
      return (
        !!session?.ai &&
        session.userId === session.ai.subjectId &&
        administrators.has(session.ai)
      )
    },
    canInspectModel(
      session: Partial<GatewaySession> | undefined,
      model: string
    ) {
      if (!session?.ai || session.userId !== session.ai.subjectId) return false
      const allowed = sessions.get(session.ai)
      return allowed === null || !!allowed?.includes(model)
    },
    connect: async (token: string) => forSession(await authenticate(token)),
  }
}
export type Gateway = ReturnType<typeof createGateway>
export type GatewayAccount = ReturnType<Gateway['forSession']>
