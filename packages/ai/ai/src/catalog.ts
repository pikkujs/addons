import { z } from 'zod'
import { CostError, decimal } from './money.js'
import { priceCeiling } from './pricing.js'

export const identifier = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,191}$/)
const tokens = z.number().int().positive().max(1_000_000_000)
const rate = z.string().max(48)
export const TokenRatesSchema = z.strictObject({
  input: rate,
  output: rate,
  read: rate.optional(),
  write: rate.optional(),
  write5m: rate.optional(),
  write1h: rate.optional(),
  reasoning: rate.optional(),
})
export type TokenRates = z.infer<typeof TokenRatesSchema>

export const PriceEntrySchema = z.strictObject({
  provider: identifier,
  model: identifier,
  region: identifier.optional(),
  tier: identifier.optional(),
  source: z.enum(['import', 'reviewed', 'override']),
  upToInputTokens: tokens,
  rates: TokenRatesSchema,
})
export type PriceEntry = z.infer<typeof PriceEntrySchema>
export const PriceSnapshotSchema = z.strictObject({
  version: identifier,
  origin: z.string().min(1).max(256),
  effectiveAt: z.number().int().nonnegative(),
  expiresAt: z.number().int().positive(),
  currency: z.literal('USD'),
  unit: z.literal('per_million_tokens'),
  rounding: z.literal('half-up-v1'),
  entries: z.array(PriceEntrySchema).min(1).max(10000),
})
export type PriceSnapshot = z.infer<typeof PriceSnapshotSchema>

/** Offline conformance data only. No live model or provider is enabled by this snapshot. */
export const fixtureCatalog: PriceSnapshot = {
  version: 'fixture-v1',
  origin: 'Pikku synthetic pricing example',
  currency: 'USD',
  unit: 'per_million_tokens',
  rounding: 'half-up-v1',
  effectiveAt: Date.UTC(2025, 0, 1),
  expiresAt: Date.UTC(2035, 0, 1),
  entries: [
    {
      provider: 'fixture.chat',
      model: 'sample',
      source: 'reviewed',
      upToInputTokens: 100000,
      rates: { input: '2', read: '0.50', write: '3', output: '5' },
    },
  ],
}

export const CapabilitiesSchema = z.enum([
  'chat',
  'responses',
  'stream',
  'tools',
  'json_schema',
])
export const ModelRouteSchema = z.strictObject({
  id: identifier,
  enabled: z.boolean(),
  provider: identifier,
  upstreamModel: identifier,
  credentialRef: identifier,
  region: identifier.optional(),
  tier: identifier.optional(),
  mode: z.enum(['metered', 'subscription', 'local']),
  payer: z.enum(['managed', 'byok', 'local', 'subscription']),
  capabilities: z.array(CapabilitiesSchema).min(1).max(5),
  cache: z.enum(['none', 'read', 'read-write', 'ttl']),
  maxInputTokens: tokens,
  maxOutputTokens: tokens,
  timeoutMs: z.number().int().positive().max(3600000),
  report: z
    .strictObject({
      authority: z.enum(['provider', 'derived']),
      unit: z.enum(['USD', 'USD_MICROS']),
      scope: z.literal('attempt'),
      payer: z.enum(['managed', 'byok']),
      includesFees: z.boolean(),
      allowZero: z.boolean(),
      absoluteToleranceMicros: z.number().int().nonnegative(),
      relativeTolerancePpm: z.number().int().min(0).max(1000000),
    })
    .optional(),
})
export type ModelRoute = z.infer<typeof ModelRouteSchema>

export type ModelRequest = {
  model: string
  provider: string
  upstreamModel: string
  stream: boolean
  tools: boolean
  structuredOutput: boolean
  endpoint?: 'chat' | 'responses'
}
export type PriceLock = {
  route: ModelRoute
  priceVersion: string | null
  entries: PriceEntry[]
}

export interface PriceCatalog {
  lookup(
    route: ModelRoute,
    asOf: number
  ): Pick<PriceLock, 'priceVersion' | 'entries'>
}

function immutable<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) immutable(child)
    Object.freeze(value)
  }
  return value
}

const rank = { import: 0, reviewed: 1, override: 2 }
const key = (
  entry: Pick<PriceEntry, 'provider' | 'model' | 'region' | 'tier'>
) => JSON.stringify([entry.provider, entry.model, entry.region, entry.tier])

export class OfflineCatalog implements PriceCatalog {
  readonly snapshot: PriceSnapshot
  private readonly models = new Map<string, Map<number, PriceEntry>>()
  constructor(snapshot: PriceSnapshot) {
    const parsed = PriceSnapshotSchema.safeParse(snapshot)
    if (!parsed.success || parsed.data.effectiveAt >= parsed.data.expiresAt)
      throw new CostError('price_unavailable', 'Invalid price snapshot')
    this.snapshot = immutable(parsed.data)
    const seen = new Set<string>()
    for (const entry of this.snapshot.entries) {
      const id = key(entry)
      const unique = JSON.stringify([id, entry.source, entry.upToInputTokens])
      if (seen.has(unique))
        throw new CostError('price_unavailable', 'Duplicate price entry')
      seen.add(unique)
      for (const value of Object.values(entry.rates))
        if (value !== undefined) decimal(value)
      const bands = this.models.get(id) ?? new Map<number, PriceEntry>()
      const previous = bands.get(entry.upToInputTokens)
      if (!previous || rank[entry.source] > rank[previous.source])
        bands.set(entry.upToInputTokens, entry)
      this.models.set(id, bands)
    }
  }

  lookup(route: ModelRoute, asOf: number) {
    const { version, effectiveAt, expiresAt } = this.snapshot
    if (!Number.isSafeInteger(asOf) || asOf < effectiveAt || asOf >= expiresAt)
      throw new CostError(
        'price_unavailable',
        'Price snapshot is outside its effective window'
      )
    const bands = this.models.get(key({ ...route, model: route.upstreamModel }))
    if (!bands) throw new CostError('price_unavailable', 'Unpriced target')
    return {
      priceVersion: version,
      entries: [...bands.values()].sort(
        (a, b) => a.upToInputTokens - b.upToInputTokens
      ),
    }
  }
}

export function validateRoute(value: ModelRoute): ModelRoute {
  const parsed = ModelRouteSchema.safeParse(value)
  if (!parsed.success)
    throw new CostError('model_denied', 'Invalid model route')
  const route = parsed.data
  if (
    (route.mode === 'metered'
      ? !['managed', 'byok'].includes(route.payer)
      : route.payer !== route.mode) ||
    (route.report && route.report.payer !== route.payer)
  )
    throw new CostError('model_denied', 'Incompatible payer or reporting basis')
  if (
    new Set(route.capabilities).size !== route.capabilities.length ||
    !route.capabilities.some((c) => c === 'chat' || c === 'responses')
  )
    throw new CostError(
      'unsupported_capability',
      'Invalid endpoint capabilities'
    )
  return route
}

export function lockRoute(
  configured: ModelRoute | undefined,
  request: ModelRequest,
  catalog: PriceCatalog | undefined,
  asOf: number
): PriceLock {
  if (!configured) throw new CostError('model_denied', 'Unknown model')
  const route = validateRoute(configured)
  if (
    !route.enabled ||
    route.id !== request.model ||
    route.provider !== request.provider ||
    route.upstreamModel !== request.upstreamModel
  )
    throw new CostError(
      'model_denied',
      'Route does not match the requested model'
    )
  const supports = (capability: z.infer<typeof CapabilitiesSchema>) =>
    route.capabilities.includes(capability)
  if (
    !supports(
      request.endpoint ??
        (request.provider.endsWith('.responses') ? 'responses' : 'chat')
    ) ||
    (request.stream && !supports('stream')) ||
    (request.tools && !supports('tools')) ||
    (request.structuredOutput && !supports('json_schema'))
  )
    throw new CostError('unsupported_capability', 'Unsupported model feature')
  if (route.mode !== 'metered')
    return immutable({ route, priceVersion: null, entries: [] })
  const selection = catalog?.lookup(route, asOf)
  if (
    !selection ||
    !identifier.safeParse(selection.priceVersion).success ||
    !Array.isArray(selection.entries)
  )
    throw new CostError('price_unavailable', 'Active price required')
  const entries: PriceEntry[] = []
  for (const candidate of selection.entries) {
    const checked = PriceEntrySchema.safeParse(candidate)
    if (!checked.success)
      throw new CostError('price_unavailable', 'Invalid price entry')
    const entry = checked.data
    if (
      entry.provider !== route.provider ||
      entry.model !== route.upstreamModel ||
      entry.region !== route.region ||
      entry.tier !== route.tier ||
      entry.upToInputTokens <= (entries.at(-1)?.upToInputTokens ?? 0)
    )
      throw new CostError('price_unavailable', 'Ambiguous price selection')
    const { read, write, write5m, write1h } = entry.rates
    if (
      (route.cache !== 'none' && read === undefined) ||
      (route.cache === 'read-write' && write === undefined) ||
      (route.cache === 'ttl' &&
        (write5m === undefined || write1h === undefined))
    )
      throw new CostError('price_unavailable', 'Missing cache rate')
    entries.push(entry)
    if (entry.upToInputTokens >= route.maxInputTokens) break
  }
  if ((entries.at(-1)?.upToInputTokens ?? 0) < route.maxInputTokens)
    throw new CostError('price_unavailable', 'No price for maximum context')
  const locked = immutable({
    route,
    priceVersion: selection.priceVersion,
    entries,
  })
  if (
    priceCeiling(locked, {
      inputTokens: route.maxInputTokens,
      outputTokens: route.maxOutputTokens,
    }) === 0
  )
    throw new CostError(
      'price_unavailable',
      'Free routes require an explicit noncommercial mode'
    )
  return locked
}
