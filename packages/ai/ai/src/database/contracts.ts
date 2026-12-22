import { z } from 'zod'
import type { UsageWebhooks } from './delivery.js'
import { identifier, type ModelRoute } from '../catalog.js'

export const gatewayScopes = [
  'gateway:inference:invoke',
  'gateway:models:read',
  'gateway:prices:read',
  'gateway:prices:manage',
  'gateway:keys:read',
  'gateway:keys:issue',
  'gateway:keys:manage',
  'gateway:budgets:read',
  'gateway:budgets:manage',
  'gateway:policies:manage',
  'gateway:routes:read',
  'gateway:routes:manage',
  'gateway:delivery:manage',
  'gateway:usage:read',
  'gateway:usage:export',
  'gateway:usage:reconcile',
] as const
export type GatewayScope = (typeof gatewayScopes)[number]
export const ScopeSchema = z.enum(gatewayScopes)
export const positive = z.number().int().positive()
export const parallelism = positive.max(10000)
export const idempotencyKey = z.string().regex(/^[!-~]{1,256}$/)
export const revision = z.number().int().nonnegative()
export const budgetWindow = z.enum(['1d', '7d', '30d', '1mo'])
export const enforcement = z.enum(['settled', 'reserved'])
export const BudgetRuleSchema = z.strictObject({
  id: identifier,
  period: budgetWindow,
  limitMicros: z.number().int().nonnegative(),
  enforcement,
  maxConcurrent: parallelism.default(8),
  subjectId: identifier.optional(),
  keyId: identifier.optional(),
  agentId: identifier.optional(),
  runId: identifier.optional(),
  provider: identifier.optional(),
  model: z.union([identifier, z.literal('*')]).optional(),
})
export type BudgetRule = z.output<typeof BudgetRuleSchema>
export const UsageEventType = z.enum([
  'usage.settled',
  'usage.unresolved',
  'usage.adjusted',
  'usage.written_off',
])
export const PutWebhookSchema = z.strictObject({
  id: identifier,
  expectedRevision: revision,
  destinationRef: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/),
  events: z.array(UsageEventType).min(1).max(4),
  idempotencyKey,
})
export const GrantsSchema = z.strictObject({
  subjects: z.array(identifier).min(1).max(64),
  scopes: z.array(ScopeSchema).max(gatewayScopes.length),
  allowModels: z.array(identifier).max(128).nullable(),
  maxConcurrent: parallelism,
  agentId: identifier.optional(),
  runId: identifier.optional(),
  owner: z.boolean(),
  delegatedBy: z.array(identifier).max(8),
  requirePolicies: z.array(identifier).max(64),
})
export type Grants = z.infer<typeof GrantsSchema>
export type GatewaySession = {
  userId: string
  scopes: string[]
  ai: {
    tenantId: string
    keyId: string
    leaseId: string
    subjectId: string
    keyRevision: number
  }
}
export type Installation = {
  installationId: string
  writerId: string
  webhooks?: UsageWebhooks
  /** Optional synchronous host allowlist, shared by discovery and admission. */
  routeAvailable?: (tenantId: string, route: Readonly<ModelRoute>) => boolean
  /** Optional explicit database clock override for deterministic simulations. */
  now?: () => number
}
type Failure =
  | 'unauthorized'
  | 'forbidden'
  | 'writer_fenced'
  | 'schema_incompatible'
  | 'version_conflict'
  | 'not_found'
  | 'idempotency_conflict'
  | 'attempt_exists'
  | 'attempt_fenced'
  | 'budget_exhausted'
  | 'concurrency_exceeded'
  | 'policy_suspended'
  | 'invalid_request'
  | 'unavailable'
  | 'cursor_expired'

export class GatewayError extends Error {
  constructor(public readonly code: Failure) {
    super(code)
    this.name = 'GatewayError'
  }
}
export function deny(code: Failure): never {
  throw new GatewayError(code)
}

export const PageSchema = z.strictObject({
  after: identifier.optional(),
  limit: positive.max(100).default(50),
})
export const ByIdSchema = z.strictObject({ id: identifier })
export const reason = z.string().trim().min(1).max(256)
export const revisionCommand = {
  id: identifier,
  expectedRevision: positive,
  idempotencyKey,
  reason: reason.optional(),
}
export function page<T extends { id: string }>(values: T[], limit: number) {
  return {
    items: values.slice(0, limit),
    next: values.length > limit ? values[limit - 1]!.id : null,
  }
}
