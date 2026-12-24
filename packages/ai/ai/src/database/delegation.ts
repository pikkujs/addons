import { InvalidKeyError } from './errors.js'
import { GrantsSchema, type Grants } from './contracts.js'
import type { Tx } from './store.js'
import type { GatewayTables } from '../../db/tables.js'

export const subset = <T>(requested: T[], allowed: T[]) =>
  requested.every((value) => allowed.includes(value))

type Key = GatewayTables['aiKey']

export function within(parent: Key, grants: Grants, expiresAt: number | null) {
  const authority = GrantsSchema.parse(JSON.parse(parent.grants))
  return (
    !grants.owner &&
    authority.scopes.includes('gateway:keys:issue') &&
    subset(grants.scopes, authority.scopes) &&
    subset(authority.subjects, grants.subjects) &&
    subset(grants.subjects, authority.subjects) &&
    parent.subjectId === grants.subjects[0] &&
    subset(authority.requirePolicies, grants.requirePolicies) &&
    grants.agentId === authority.agentId &&
    grants.runId === authority.runId &&
    grants.maxConcurrent <= authority.maxConcurrent &&
    (authority.allowModels === null ||
      (grants.allowModels !== null &&
        subset(grants.allowModels, authority.allowModels))) &&
    (parent.expiresAt === null ||
      (expiresAt !== null && expiresAt <= Number(parent.expiresAt)))
  )
}

// Per-key caps have no shared pool. Never let a delegated key evade a cap on its issuer.
// Use subject policies to give the issuer and its delegates a common allowance.
export async function cappedIssuer(
  trx: Tx,
  tenantId: string,
  issuers: string[]
) {
  const rows = await trx
    .selectFrom('aiBudget')
    .select('rule')
    .where('tenantId', '=', tenantId)
    .where('state', '!=', 'retired')
    .execute()
  return rows.some((row) => issuers.includes(JSON.parse(row.rule).keyId))
}

/** Only non-bootstrap delegation needs this check. Read every ancestor in the same guarded transaction. */
export async function verifyDelegation(
  trx: Tx,
  tenantId: string,
  grants: Grants,
  expiresAt: number | null,
  now: number
) {
  const ids = grants.delegatedBy
  if (!ids.length) return
  const parents = await trx
    .selectFrom('aiKey')
    .selectAll()
    .where('tenantId', '=', tenantId)
    .where('id', 'in', ids)
    .execute()
  if (
    parents.length !== ids.length ||
    parents.some(
      (row) =>
        row.state !== 'active' ||
        (row.expiresAt !== null && Number(row.expiresAt) <= now) ||
        !within(row, grants, expiresAt)
    ) ||
    (await cappedIssuer(trx, tenantId, ids))
  )
    throw new InvalidKeyError()
}
