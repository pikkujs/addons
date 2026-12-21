import type { ModelRequest, PriceLock } from './catalog.js'
import type { CostDecision, Evidence } from './pricing.js'

export type AttemptOptions = {
  idempotencyKey?: string
  /** Stable digest of a canonical request. Do not retain prompts. */
  fingerprint?: string
  maxOutputTokens?: number
  /** Trusted upper bound from the selected transport. */
  inputTokenBound?: number
}

export type Attempt = {
  id: string
  fence: number
  price: PriceLock
  maxOutputTokens: number
}

/** Request-scoped authority bound to a verified credential by the host. */
export interface BudgetAdmission {
  admit(request: ModelRequest, options: AttemptOptions): Promise<Attempt>
}
export interface SettlementCoordinator {
  beforeDispatch(attempt: Attempt, verifiedInputBound?: number): Promise<void>
  /** One transaction for evidence, price decision, holds, feed position and outbox rows. */
  commit(attempt: Attempt, evidence: Evidence): Promise<CostDecision>
}
export type AttemptAuthority = BudgetAdmission & SettlementCoordinator

export type BudgetWindow = '1d' | '7d' | '30d' | '1mo'
export type BudgetStatus = {
  model: string
  asOf: number
  eligible: boolean
  limits: {
    id: string
    period: BudgetWindow
    enforcement: 'settled' | 'reserved'
    limitMicros: number
    settledMicros: number
    heldMicros: number
    remainingMicros: number
    nextReleaseAt: number | null
  }[]
}
export interface BudgetReader {
  getBudgetStatus(input: { model: string }): Promise<BudgetStatus>
}

export type UsageFilter = {
  from: number
  until: number
  model?: string
  keyId?: string
  provider?: string
}
export interface UsageReader {
  getUsageSummary(input: UsageFilter): Promise<{
    settled: number
    unresolved: number
    providerCostMicros: number
    inputTokens: number
    outputTokens: number
  }>
}
