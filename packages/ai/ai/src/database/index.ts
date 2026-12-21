import { verifyDelegation } from './delegation.js'
import { identifier } from '../catalog.js'
import {
  deny,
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
import { accounting } from './accounting.js'
import {
  bootstrap,
  checked,
  digest,
  guard,
  scoped,
  activeLease,
  type DB,
} from './store.js'
export type { GatewayTables } from '../../db/tables.js'
export * from './contracts.js'
export * from './usage-event.js'
export { verifyUsageWebhook, type UsageWebhooks } from './delivery.js'

/** One instance per host database. Use the same writer identity on all active replicas. */
export function createGateway(db: DB, options: Installation) {
  const installation = Object.freeze({
    ...options,
    installationId: identifier.parse(options.installationId),
    writerId: identifier.parse(options.writerId),
  })
  const sessions = new WeakMap<GatewaySession['ai'], string[] | null>()
  const administrators = new WeakSet<GatewaySession['ai']>()
  async function authenticate(token: string): Promise<GatewaySession> {
    if (typeof token !== 'string' || !/^pkai_[a-f0-9]{64}$/.test(token))
      deny('unauthorized')
    const verifier = await digest(token)
    const lease = await db
      .selectFrom('aiLease')
      .select(['tenantId', 'keyId', 'id', 'subjectId'])
      .where('verifier', '=', verifier)
      .executeTakeFirst()
    if (!lease) deny('unauthorized')
    const { tenantId, keyId, subjectId } = lease
    return db.transaction().execute(async (trx) => {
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
        deny('unauthorized')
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
      deny('unauthorized')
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
  return {
    bootstrap: bootstrap(db, installation, {
      subjects: [],
      owner: true,
      delegatedBy: [],
      requirePolicies: [],
      maxConcurrent: 16,
      allowModels: null,
      scopes: [...gatewayScopes],
    }),
    authenticate,
    forSession,
    isMember(session: Partial<GatewaySession> | undefined) {
      return (
        !!session?.ai &&
        session.userId === session.ai.subjectId &&
        sessions.has(session.ai)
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
