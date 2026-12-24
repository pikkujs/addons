import { z } from 'zod'
import type { PriceLock, ModelRoute, TokenRates } from './catalog.js'
import {
  asInteger,
  PriceUnavailableError,
  InvalidUsageError,
  InvalidCostRequestError,
  CostError,
  decimal,
  toMicros,
} from './money.js'

const counter = z.number().int().nonnegative()
export const UsageSchema = z.strictObject({
  inputTokens: counter,
  outputTokens: counter,
  uncachedTokens: counter.optional(),
  cacheReadTokens: counter.optional(),
  cacheWriteTokens: counter.optional(),
  cacheWrite5mTokens: counter.optional(),
  cacheWrite1hTokens: counter.optional(),
  reasoningTokens: counter.optional(),
})
export type Usage = z.infer<typeof UsageSchema>
export const EvidenceSchema = z
  .strictObject({
    outcome: z.enum(['completed', 'cancelled', 'failed', 'unresolved']),
    dispatched: z.boolean(),
    providerRequestId: z
      .string()
      .regex(/^[A-Za-z0-9._:/-]{1,256}$/)
      .optional(),
    usage: UsageSchema.optional(),
    reportedCost: z
      .string()
      .max(48)
      .refine((value) => {
        try {
          decimal(value)
          return true
        } catch {
          return false
        }
      })
      .optional(),
    error: z
      .enum(['conflicting_usage', 'invalid_cost', 'invalid_usage'])
      .optional(),
  })
  .refine(
    (value) =>
      !value.usage ||
      Number.isSafeInteger(value.usage.inputTokens + value.usage.outputTokens)
  )
export type Evidence = z.infer<typeof EvidenceSchema>
type EvidenceAmounts = {
  calculatedCostMicros: number | null
  reportedCostMicros: number | null
  varianceMicros?: number
  drift?: boolean
}
export type CostDecision = EvidenceAmounts &
  (
    | {
        status: 'settled'
        costSource:
          'calculated' | 'provider' | 'local' | 'subscription' | 'reconciled'
        providerCostMicros: number
        reason?: never
      }
    | {
        status: 'unresolved' | 'not_dispatched'
        costSource: null
        providerCostMicros: null
        reason: string
      }
  )

function invalid(reason: string): never {
  throw new InvalidUsageError(reason)
}

/** Input totals returned here include cached reads and writes exactly once. */
export function normalizeUsage(
  usage: Usage,
  layout: 'inclusive' | 'disjoint',
  cache: ModelRoute['cache'] = 'read-write'
) {
  const parsed = UsageSchema.safeParse(usage)
  if (!parsed.success) invalid('Invalid counters')
  const data = parsed.data
  const read = data.cacheReadTokens ?? (cache === 'none' ? 0 : undefined)
  if (read === undefined || (cache === 'none' && read !== 0))
    invalid('Missing or inconsistent cache reads')
  let write = data.cacheWriteTokens
  if (cache === 'none' || cache === 'read') {
    if (write) invalid('Unexpected cache write')
    write = 0
  }
  const short = data.cacheWrite5mTokens
  const long = data.cacheWrite1hTokens
  if (short !== undefined || long !== undefined) {
    if (short === undefined || long === undefined)
      invalid('Partial cache lifetimes')
    const total = asInteger(short + long)
    if (write !== undefined && total !== write)
      invalid('Cache lifetimes disagree with total')
    write = total
  }
  if (
    write === undefined &&
    layout === 'inclusive' &&
    data.uncachedTokens !== undefined
  )
    write = asInteger(data.inputTokens - data.uncachedTokens - read)
  if (write === undefined) invalid('Missing cache writes')
  if (cache === 'ttl' && write > 0 && short === undefined)
    invalid('Missing cache lifetimes')
  const total = asInteger(
    data.inputTokens + (layout === 'disjoint' ? read + write : 0)
  )
  const uncached = asInteger(total - read - write)
  if (data.uncachedTokens !== undefined && data.uncachedTokens !== uncached)
    invalid('Inconsistent ordinary input')
  if ((data.reasoningTokens ?? 0) > data.outputTokens)
    invalid('Reasoning exceeds output')
  return {
    ...data,
    inputTokens: total,
    uncachedTokens: uncached,
    cacheReadTokens: read,
    cacheWriteTokens: write,
  }
}

function charge(tokens: number, rate: string | undefined) {
  if (tokens === 0) return 0n
  if (rate === undefined) throw new PriceUnavailableError('Missing rate')
  return BigInt(tokens) * decimal(rate)
}

function writeRates(route: ModelRoute, rates: TokenRates) {
  if (route.cache === 'ttl') return [rates.write5m, rates.write1h]
  return route.cache === 'read-write' ? [rates.write] : []
}

export function priceCeiling(
  lock: PriceLock,
  bounds: { inputTokens: number; outputTokens: number }
): number {
  const { route } = lock
  const input = asInteger(bounds.inputTokens)
  const output = asInteger(bounds.outputTokens)
  if (input > route.maxInputTokens || output > route.maxOutputTokens)
    throw new InvalidCostRequestError('Requested tokens exceed route bounds')
  if (route.mode !== 'metered') return 0
  let ceiling = 0n
  for (const entry of lock.entries) {
    const rates = entry.rates
    const inputRates = [
      rates.input,
      ...(route.cache === 'none' ? [] : [rates.read]),
      ...writeRates(route, rates),
    ]
    const outputRates =
      rates.reasoning === undefined
        ? [rates.output]
        : [rates.output, rates.reasoning]
    const worst = (rates: (string | undefined)[], n: number) =>
      rates.reduce((max, rate) => {
        const value = charge(n, rate)
        return value > max ? value : max
      }, 0n)
    const amount =
      worst(inputRates, Math.min(input, entry.upToInputTokens)) +
      worst(outputRates, output)
    if (amount > ceiling) ceiling = amount
    if (entry.upToInputTokens >= input) return toMicros(ceiling, 'ceil')
  }
  throw new PriceUnavailableError('No ceiling for this context')
}

export function calculateCost(lock: PriceLock, usage: Usage): number {
  const data = normalizeUsage(usage, 'inclusive', lock.route.cache)
  if (lock.route.mode !== 'metered') return 0
  const rates = lock.entries.find(
    (e) => e.upToInputTokens >= data.inputTokens
  )?.rates
  if (!rates) invalid('Unpriced context length')
  if (rates.reasoning !== undefined && data.reasoningTokens === undefined)
    invalid('Missing reasoning count')
  const reasoning = rates.reasoning === undefined ? 0 : data.reasoningTokens!
  const writes =
    lock.route.cache === 'ttl'
      ? charge(data.cacheWrite5mTokens ?? 0, rates.write5m) +
        charge(data.cacheWrite1hTokens ?? 0, rates.write1h)
      : charge(data.cacheWriteTokens, rates.write)
  const value =
    charge(data.uncachedTokens, rates.input) +
    charge(data.cacheReadTokens, rates.read) +
    writes +
    charge(data.outputTokens - reasoning, rates.output) +
    charge(reasoning, rates.reasoning)
  return toMicros(value)
}

const uncertain = (
  reason: string
): Extract<CostDecision, { costSource: null }> => ({
  status: 'unresolved',
  costSource: null,
  providerCostMicros: null,
  calculatedCostMicros: null,
  reportedCostMicros: null,
  reason,
})

/** Accept only evidence captured by a trusted provider adapter. */
export function priceAttempt(
  lock: PriceLock,
  evidence: Evidence
): CostDecision {
  const parsed = EvidenceSchema.safeParse(evidence)
  if (!parsed.success) return uncertain('invalid_evidence')
  const data = parsed.data
  if (!data.dispatched) {
    if (
      data.usage ||
      data.reportedCost !== undefined ||
      data.outcome === 'completed'
    )
      return uncertain('inconsistent_dispatch')
    return { ...uncertain('not_dispatched'), status: 'not_dispatched' }
  }
  if (data.error) return uncertain(data.error)
  const { mode, report } = lock.route
  try {
    const calculated = data.usage ? calculateCost(lock, data.usage) : null
    if (mode !== 'metered') {
      if (!data.usage) return uncertain('missing_usage')
      return {
        status: 'settled',
        costSource: mode,
        providerCostMicros: 0,
        calculatedCostMicros: null,
        reportedCostMicros: null,
      }
    }
    let reported: number | null = null
    if (report && data.reportedCost !== undefined) {
      const amount = decimal(data.reportedCost)
      if (!amount && !report.allowZero) return uncertain('unexpected_zero')
      reported = toMicros(report.unit === 'USD' ? amount * 1000000n : amount)
    }
    const verified = report?.authority === 'provider' && reported !== null
    const selected = verified ? reported : calculated
    if (selected === null) return uncertain('missing_usage')
    const result: CostDecision = {
      status: 'settled',
      costSource: verified ? 'provider' : 'calculated',
      providerCostMicros: selected,
      calculatedCostMicros: calculated,
      reportedCostMicros: reported,
    }
    if (reported !== null && calculated !== null && report) {
      result.varianceMicros = reported - calculated
      const difference = Math.abs(result.varianceMicros)
      result.drift =
        difference > report.absoluteToleranceMicros &&
        BigInt(difference) * 1000000n >
          BigInt(calculated) * BigInt(report.relativeTolerancePpm)
    }
    return result
  } catch (error) {
    if (error instanceof CostError) return uncertain(error.code)
    throw error
  }
}
