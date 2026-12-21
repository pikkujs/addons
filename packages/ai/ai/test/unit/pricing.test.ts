import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CostError,
  priceAttempt,
  normalizeUsage,
  priceCeiling,
  lockRoute,
  OfflineCatalog,
  fixtureCatalog,
  type ModelRoute,
  type PriceSnapshot,
  type TokenRates,
  type Usage,
} from '../../src/index.js'

const now = Date.UTC(2026, 11, 21)
const route: ModelRoute = {
  id: 'reasoning',
  provider: 'fixture.chat',
  upstreamModel: 'sample',
  credentialRef: 'primary',
  enabled: true,
  mode: 'metered',
  payer: 'managed',
  capabilities: ['chat', 'tools', 'stream'],
  cache: 'read-write',
  maxInputTokens: 1000,
  maxOutputTokens: 128,
  timeoutMs: 10000,
}
const request = {
  model: 'reasoning',
  provider: route.provider,
  upstreamModel: route.upstreamModel,
  stream: false,
  tools: false,
  structuredOutput: false,
}
const usage: Usage = {
  inputTokens: 100,
  cacheReadTokens: 60,
  cacheWriteTokens: 10,
  outputTokens: 12,
  reasoningTokens: 4,
}
const card = (
  rates: Partial<TokenRates> = {},
  changes: Partial<PriceSnapshot> = {}
): PriceSnapshot => ({
  ...fixtureCatalog,
  entries: fixtureCatalog.entries.map((item) => ({
    ...item,
    rates: { ...item.rates, ...rates },
  })),
  ...changes,
})
const lock = (
  rates: Partial<TokenRates> = {},
  changes: Partial<ModelRoute> = {}
) =>
  lockRoute(
    { ...route, ...changes },
    request,
    new OfflineCatalog(card(rates)),
    now
  )
const bill = (
  rates: Partial<TokenRates> = {},
  data: Usage = usage,
  changes: Partial<ModelRoute> = {}
) =>
  priceAttempt(lock(rates, changes), {
    outcome: 'completed',
    dispatched: true,
    usage: data,
  })
const trusted = {
  unit: 'USD',
  payer: 'managed',
  scope: 'attempt',
  authority: 'provider',
  includesFees: false,
  allowZero: false,
  absoluteToleranceMicros: 2,
  relativeTolerancePpm: 10000,
} as const

describe('one price calculation for one attempt', () => {
  test('inclusive and disjoint cache totals produce the same 180 micros', () => {
    for (const [layout, data] of [
      ['inclusive', usage],
      ['inclusive', { ...usage, uncachedTokens: 30 }],
      ['disjoint', { ...usage, inputTokens: 30 }],
    ] as const) {
      const quantities = normalizeUsage(data, layout)
      assert.equal(quantities.inputTokens, 100)
      assert.equal(quantities.uncachedTokens, 30)
      assert.deepEqual(bill({}, quantities), {
        status: 'settled',
        costSource: 'calculated',
        providerCostMicros: 180,
        calculatedCostMicros: 180,
        reportedCostMicros: null,
      })
    }
  })
  test('reasoning is charged once whether counted inside output or at a separate rate', () => {
    assert.equal(bill({ reasoning: '8' }).providerCostMicros, 192)
    assert.equal(
      bill({ reasoning: '8' }, { ...usage, reasoningTokens: undefined }).status,
      'unresolved'
    )
    assert.equal(
      bill({}, { ...usage, reasoningTokens: undefined }).providerCostMicros,
      180
    )
  })
  test('TTL split is exclusive, complete and required when the rates differ', () => {
    const rates = { write: undefined, write5m: '3', write1h: '7' }
    const changes = { cache: 'ttl' as const }
    const data = { ...usage, cacheWrite5mTokens: 6, cacheWrite1hTokens: 4 }
    assert.equal(bill(rates, data, changes).providerCostMicros, 196)
    assert.equal(bill(rates, usage, changes).status, 'unresolved')
    assert.equal(
      bill(rates, { ...data, cacheWrite1hTokens: 5 }, changes).status,
      'unresolved'
    )
    assert.equal(
      bill(rates, { ...data, cacheWrite1hTokens: undefined }, changes).status,
      'unresolved'
    )
  })
  test('round once after summing exact decimals, ceil the hold, reject unsafe totals', () => {
    const rates = { input: '0.3', read: '0.1', write: '0.2', output: '0.2' }
    assert.equal(
      bill(rates, {
        inputTokens: 1,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        outputTokens: 1,
      }).providerCostMicros,
      1
    )
    assert.equal(
      bill(
        { ...rates, output: '0.199999999999999999' },
        {
          inputTokens: 1,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 1,
        }
      ).providerCostMicros,
      0
    )
    assert.equal(
      priceCeiling(lock(rates), { inputTokens: 1, outputTokens: 1 }),
      1
    )
    assert.equal(
      priceCeiling(lock(), { inputTokens: 100, outputTokens: 12 }),
      360
    )
    assert.equal(
      priceCeiling(
        lock(
          { write: undefined, write5m: '3', write1h: '7', reasoning: '10' },
          { cache: 'ttl' }
        ),
        { inputTokens: 100, outputTokens: 12 }
      ),
      820
    )
    assert.throws(() => lock({ output: '9007199254740991' }), CostError)
    assert.throws(
      () => priceCeiling(lock(), { inputTokens: 1001, outputTokens: 12 }),
      CostError
    )
  })
  for (const [label, extra] of Object.entries({
    negative: { inputTokens: -1 },
    fraction: { inputTokens: 0.1 },
    unsafe: { inputTokens: Number.MAX_SAFE_INTEGER + 1 },
    overflow: { cacheReadTokens: 99 },
    reasoning: { reasoningTokens: 13 },
    wrongBasis: { uncachedTokens: 100 },
    missing: { cacheReadTokens: undefined },
    missingWrites: { cacheWriteTokens: undefined },
    fake: { providerCostMicros: 1 },
  }))
    test('quarantines ' + label + ' counters', () => {
      assert.equal(bill({}, { ...usage, ...extra }).status, 'unresolved')
    })
  test('only an explicitly disabled feature makes an omitted counter harmless', () => {
    assert.equal(
      bill(
        { read: undefined, write: undefined },
        { inputTokens: 100, outputTokens: 12 },
        { cache: 'none' }
      ).providerCostMicros,
      260
    )
    assert.equal(bill({}, usage, { cache: 'none' }).status, 'unresolved')
    assert.equal(
      bill({}, { ...usage, uncachedTokens: 30, cacheWriteTokens: undefined })
        .providerCostMicros,
      180
    )
  })
})

describe('trusted cost basis', () => {
  const cost = (
    amount: string | undefined,
    report: ModelRoute['report'] = trusted,
    data: Usage | undefined = usage
  ) =>
    priceAttempt(lock({}, { report }), {
      dispatched: true,
      outcome: 'failed',
      usage: data,
      reportedCost: amount,
    })
  test('verified provider amount keeps the independent calculation and flags material drift', () => {
    const decision = cost('0.000205')
    assert.deepEqual(decision, {
      status: 'settled',
      costSource: 'provider',
      providerCostMicros: 205,
      calculatedCostMicros: 180,
      reportedCostMicros: 205,
      varianceMicros: 25,
      drift: true,
    })
    assert.equal(cost('0.000182').drift, false)
    assert.equal(
      cost('181', { ...trusted, unit: 'USD_MICROS' }).providerCostMicros,
      181
    )
    assert.equal(cost('0.0001805').providerCostMicros, 181)
    assert.equal(cost('2e-6').providerCostMicros, 2)
  })
  test('derived proxy evidence and untrusted fields cannot set the charge', () => {
    assert.equal(
      cost('0.002', { ...trusted, authority: 'derived' }).providerCostMicros,
      180
    )
    assert.equal(
      priceAttempt(lock(), {
        dispatched: true,
        outcome: 'completed',
        usage,
        reportedCost: '0.002',
      }).providerCostMicros,
      180
    )
    assert.equal(cost(undefined).providerCostMicros, 180)
    assert.equal(
      priceAttempt(lock(), { dispatched: true, outcome: 'failed' }).status,
      'unresolved'
    )
    assert.equal(
      priceAttempt(lock(), { dispatched: false, outcome: 'cancelled' }).status,
      'not_dispatched'
    )
    assert.equal(
      priceAttempt(lock(), { dispatched: true, outcome: 'cancelled', usage })
        .providerCostMicros,
      180
    )
    assert.equal(
      priceAttempt(lock(), {
        dispatched: true,
        outcome: 'completed',
        usage,
        error: 'conflicting_usage',
      }).status,
      'unresolved'
    )
  })
  test('zero and missing are distinct, invalid amounts are quarantined', () => {
    for (const amount of [
      '0',
      '-1',
      ' 1',
      '',
      'NaN',
      '9999999999999',
      '1e1000',
      '0x42',
      '0.001 USD',
    ]) {
      assert.equal(cost(amount).status, 'unresolved', amount)
    }
    assert.equal(
      cost('0', { ...trusted, allowZero: true }).providerCostMicros,
      0
    )
    assert.equal(
      priceAttempt(lock({}, { report: trusted }), {
        dispatched: true,
        outcome: 'cancelled',
        reportedCost: '0.000012',
      }).providerCostMicros,
      12
    )
    assert.throws(
      () => lock({}, { report: { ...trusted, payer: 'byok' } }),
      CostError
    )
  })
})

describe('explicit routes and immutable catalog versions', () => {
  test('catalog ingestion cannot turn on a model or permit an unverified capability', () => {
    let calls = 0
    const catalog = new OfflineCatalog(fixtureCatalog)
    for (const choose of [
      () => lockRoute(undefined, request, catalog, now),
      () => lockRoute({ ...route, enabled: false }, request, catalog, now),
      () => lockRoute(route, { ...request, provider: 'other' }, catalog, now),
      () =>
        lockRoute(route, { ...request, upstreamModel: 'other' }, catalog, now),
      () => lockRoute(route, { ...request, model: 'other' }, catalog, now),
      () =>
        lockRoute(route, { ...request, structuredOutput: true }, catalog, now),
      () => lockRoute(route, request, catalog, fixtureCatalog.expiresAt),
      () => lockRoute(route, request, catalog, fixtureCatalog.effectiveAt - 1),
      () => lockRoute(route, request, undefined, now),
      () => lockRoute({ ...route, region: 'west' }, request, catalog, now),
      () => lockRoute({ ...route, mode: 'local' }, request, catalog, now),
      () => lock({ read: undefined }),
      () => lock({ write: undefined }),
      () => lock({ write: '-2' }),
      () => lock({ input: 'NaN' }),
    ])
      assert.throws(() => {
        choose()
        calls++
      }, CostError)
    assert.equal(calls, 0)
    assert.throws(
      () => new OfflineCatalog({ ...fixtureCatalog, currency: 'EUR' } as never),
      CostError
    )
  })
  test('overrides beat reviewed and imported entries and admission freezes the selected rate', () => {
    const base = fixtureCatalog.entries[0]!
    const entries = [
      { ...base, source: 'import' as const },
      {
        ...base,
        source: 'reviewed' as const,
        rates: { ...base.rates, input: '3' },
      },
      {
        ...base,
        source: 'override' as const,
        rates: { ...base.rates, input: '4' },
      },
    ]
    const catalog = new OfflineCatalog({ ...fixtureCatalog, entries })
    const first = lockRoute(route, request, catalog, now)
    entries[2]!.rates.input = '100'
    const second = lockRoute(
      route,
      request,
      new OfflineCatalog(card({ input: '5' }, { version: 'fixture-v2' })),
      now
    )
    assert.equal(
      priceAttempt(first, { dispatched: true, outcome: 'completed', usage })
        .providerCostMicros,
      240
    )
    assert.equal(
      priceAttempt(second, { dispatched: true, outcome: 'completed', usage })
        .providerCostMicros,
      270
    )
    assert.notEqual(first.priceVersion, second.priceVersion)
    assert.throws(
      () => new OfflineCatalog({ ...fixtureCatalog, entries: [base, base] }),
      CostError
    )
  })
  test('context tiers are chosen by total input and the ceiling covers every tier', () => {
    const low = { ...fixtureCatalog.entries[0]!, upToInputTokens: 99 }
    const high = { ...card({ output: '9' }).entries[0]!, upToInputTokens: 1000 }
    const catalog = new OfflineCatalog({
      ...fixtureCatalog,
      entries: [high, low],
    })
    const pinned = lockRoute(route, request, catalog, now)
    assert.equal(
      priceAttempt(pinned, { dispatched: true, outcome: 'completed', usage })
        .providerCostMicros,
      228
    )
    assert.equal(
      priceCeiling(pinned, { inputTokens: 100, outputTokens: 12 }),
      408
    )
    assert.throws(
      () =>
        lockRoute(
          route,
          request,
          new OfflineCatalog({ ...fixtureCatalog, entries: [low] }),
          now
        ),
      CostError
    )
  })
  test('only an explicit local or subscription mode can run without a catalog', () => {
    for (const mode of ['local', 'subscription'] as const) {
      const pinned = lockRoute(
        { ...route, mode, payer: mode },
        request,
        undefined,
        now
      )
      const result = priceAttempt(pinned, {
        outcome: 'completed',
        dispatched: true,
        usage,
      })
      assert.equal(result.costSource, mode)
      assert.equal(result.providerCostMicros, 0)
    }
  })
})

test('every one of 1,000 deterministic usage mixes is within the hold and matches independent tenths-of-a-micro arithmetic', () => {
  let seed = 813
  const next = (limit: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % limit
  }
  const pinned = lock(
    {
      input: '2.3',
      read: '0.3',
      write: undefined,
      write5m: '3.7',
      write1h: '6.1',
      output: '5.9',
      reasoning: '8.2',
    },
    { cache: 'ttl' }
  )
  for (let n = 0; n < 1000; n++) {
    const total = next(1000)
    const read = next(total + 1)
    const short = next(total - read + 1)
    const long = next(total - read - short + 1)
    const ordinary = total - read - short - long
    const output = next(128)
    const reasoning = next(output + 1)
    const expected = Math.floor(
      (23 * ordinary +
        3 * read +
        37 * short +
        61 * long +
        59 * (output - reasoning) +
        82 * reasoning +
        5) /
        10
    )
    const decision = priceAttempt(pinned, {
      dispatched: true,
      outcome: 'completed',
      usage: {
        inputTokens: total,
        cacheReadTokens: read,
        cacheWriteTokens: short + long,
        cacheWrite5mTokens: short,
        cacheWrite1hTokens: long,
        outputTokens: output,
        reasoningTokens: reasoning,
      },
    })
    assert.equal(decision.providerCostMicros, expected)
    assert.ok(
      expected <=
        priceCeiling(pinned, { inputTokens: total, outputTokens: output })
    )
  }
})
test('unverified hosts cannot assert an alternate payer, total, or nominal free charge', () => {
  const locked = lock()
  for (const extra of [
    { costMicros: 1 },
    { payer: 'local' },
    { usage: { ...usage, inputTokens: -1 } },
    { reportedCost: 123.45 },
  ]) {
    const evidence = {
      outcome: 'completed' as const,
      dispatched: true,
      usage,
      ...extra,
    }
    assert.equal(priceAttempt(locked, evidence as never).status, 'unresolved')
  }
})
test('a provider amount without a verified route can never substitute for incomplete usage', () => {
  const noReport = priceAttempt(lock(), {
    dispatched: true,
    outcome: 'completed',
    reportedCost: '0.000002',
  })
  const derived = priceAttempt(
    lock({}, { report: { ...trusted, authority: 'derived' } }),
    { dispatched: true, outcome: 'completed', reportedCost: '0.01' }
  )
  assert.equal(noReport.status, 'unresolved')
  assert.equal(derived.status, 'unresolved')
})
