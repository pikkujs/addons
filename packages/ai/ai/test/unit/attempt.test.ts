import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fixtureCatalog,
  languageModelMeter,
  lockRoute,
  OfflineCatalog,
  priceAttempt,
  type AttemptAuthority,
  type ModelRoute,
} from '../../src/index.js'

const route: ModelRoute = {
  id: 'alias',
  provider: 'fixture.chat',
  upstreamModel: 'sample',
  credentialRef: 'primary',
  enabled: true,
  mode: 'metered',
  payer: 'managed',
  capabilities: ['chat', 'stream'],
  cache: 'none',
  maxInputTokens: 1000,
  maxOutputTokens: 128,
  timeoutMs: 10000,
}
const request = {
  model: 'alias',
  provider: route.provider,
  upstreamModel: 'sample',
  stream: true,
  tools: false,
  structuredOutput: false,
}
const evidence = {
  dispatched: true,
  outcome: 'completed' as const,
  usage: { inputTokens: 100, outputTokens: 12 },
}

test('a provider call has a persisted intent and one atomic receipt pinned at admission', async () => {
  let current = fixtureCatalog
  const order: string[] = []
  const authority: AttemptAuthority = {
    async admit(model, options) {
      order.push('admit')
      assert.equal(options.idempotencyKey, 'job-1')
      const price = lockRoute(
        route,
        model,
        new OfflineCatalog(current),
        Date.UTC(2026, 1, 1)
      )
      return { id: 'one', fence: 1, price, maxOutputTokens: 64 }
    },
    async beforeDispatch(attempt) {
      assert.equal(attempt.id, 'one')
      order.push('intent')
    },
    async commit(attempt, received) {
      order.push('commit')
      assert.equal(attempt.price.priceVersion, 'fixture-v1')
      return priceAttempt(attempt.price, received)
    },
  }
  const attempt = await languageModelMeter(authority, () => ({
    idempotencyKey: 'job-1',
    fingerprint: 'fixture',
  })).authorize(request)
  assert.equal(attempt.maxOutputTokens, 64)
  await attempt.beforeDispatch()
  order.push('provider')
  current = { ...fixtureCatalog, version: 'v2', entries: [] }
  const receipt = await attempt.settle(evidence)
  assert.deepEqual(order, ['admit', 'intent', 'provider', 'commit'])
  assert.deepEqual(receipt, { costMicros: 260 })
})
test('unresolved financial evidence is committed before the metered step rejects', async () => {
  const price = lockRoute(
    route,
    request,
    new OfflineCatalog(fixtureCatalog),
    Date.UTC(2026, 1, 1)
  )
  let committed = 0
  const authority: AttemptAuthority = {
    async admit() {
      return { id: 'one', fence: 1, price, maxOutputTokens: 64 }
    },
    async beforeDispatch() {},
    async commit(attempt, evidence) {
      committed++
      return priceAttempt(attempt.price, evidence)
    },
  }
  const attempt = await languageModelMeter(authority).authorize(request)
  await attempt.beforeDispatch()
  await assert.rejects(
    attempt.settle({ dispatched: true, outcome: 'unresolved' }),
    /unresolved/i
  )
  assert.equal(committed, 1)
})

test('a third-party price lookup cannot introduce an unpriced target', () => {
  const bad = {
    lookup: () => ({
      priceVersion: 'tampered',
      entries: [
        {
          ...fixtureCatalog.entries[0]!,
          rates: { input: '0', output: undefined as never },
        },
      ],
    }),
  }
  assert.throws(() => lockRoute(route, request, bad, 0))
})

test('zero priced paid routes require an explicit noncommercial route', () => {
  const zero = {
    ...fixtureCatalog,
    entries: [
      { ...fixtureCatalog.entries[0]!, rates: { input: '0', output: '0' } },
    ],
  }
  assert.throws(() =>
    lockRoute(route, request, new OfflineCatalog(zero), Date.UTC(2026, 1, 1))
  )
})

test('a failed price lookup cannot implicitly become a successful free settlement', async () => {
  const price = lockRoute(
    route,
    request,
    new OfflineCatalog(fixtureCatalog),
    Date.UTC(2026, 1, 1)
  )
  const authority: AttemptAuthority = {
    async admit() {
      return { id: 'one', fence: 1, price, maxOutputTokens: 64 }
    },
    async beforeDispatch() {},
    async commit() {
      return { status: 'settled', providerCostMicros: null } as never
    },
  }
  const attempt = await languageModelMeter(authority).authorize(request)
  await attempt.beforeDispatch()
  await assert.rejects(attempt.settle(evidence), /invalid.*receipt/i)
})

test('an adapter selecting Responses cannot use a Chat-only authorization', () => {
  const provider = 'fixture.responses'
  assert.throws(
    () =>
      lockRoute(
        { ...route, provider, mode: 'local', payer: 'local' },
        { ...request, provider },
        undefined,
        0
      ),
    /feature|capability/i
  )
})
