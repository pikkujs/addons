import { identifier } from '../catalog.js'
import {
  deny,
  gatewayScopes,
  GrantsSchema,
  type GatewaySession,
  type Installation,
} from './contracts.js'
import { management } from './management.js'
import { accounting } from './accounting.js'
import { bootstrap, checked, digest, guard, scoped, type DB } from './store.js'
export type { GatewayTables } from '../../db/tables.js'
export * from './contracts.js'

/** One instance per host database. Use the same writer identity on all active replicas. */
export function createGateway(db: DB, options: Installation) {
  const installation = Object.freeze({
    ...options,
    installationId: identifier.parse(options.installationId),
    writerId: identifier.parse(options.writerId),
  })
  const sessions = new WeakMap<GatewaySession['ai'], string[] | null>()
  async function authenticate(token: string): Promise<GatewaySession> {
    if (typeof token !== 'string' || !/^pkai_[a-f0-9]{64}$/.test(token))
      deny('unauthorized')
    const verifier = await digest(token)
    const lease = await db
      .selectFrom('aiLease')
      .select(['tenantId', 'keyId', 'id', 'subjectId'])
      .where('verifier', '=', verifier)
      .where('revokedAt', 'is', null)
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
        .where('leaseId', '=', lease.id)
        .where('subjectId', '=', subjectId)
        .executeTakeFirst()
      if (
        tenant.state !== 'active' ||
        !key ||
        key.state !== 'active' ||
        (key.expiresAt !== null && checked(key.expiresAt) <= now)
      )
        deny('unauthorized')
      const grants = GrantsSchema.parse(JSON.parse(key.grants))
      const ai = Object.freeze({
        tenantId,
        keyId,
        leaseId: lease.id,
        subjectId,
        keyRevision: key.revision,
      })
      sessions.set(ai, grants.allowModels)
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
      ...accounting(context),
    }
  }
  return {
    bootstrap: bootstrap(db, installation, {
      subjects: [],
      owner: true,
      maxConcurrent: 16,
      allowModels: null,
      scopes: [...gatewayScopes],
    }),
    authenticate,
    forSession,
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
