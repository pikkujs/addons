# @pikku/addon-ai

An MIT-licensed Pikku addon for host-controlled AI routing and accounting.
The calculator runs offline. The host chooses each allowed provider, model,
credential reference, payer and capability. Loading prices enables no models.

## Reproduce a price

```ts
import {
  OfflineCatalog, fixtureCatalog, lockRoute, priceAttempt,
  type ModelRoute,
} from '@pikku/addon-ai'

const route: ModelRoute = {
  id: 'demo', enabled: true, mode: 'metered', payer: 'byok',
  provider: 'fixture.chat', upstreamModel: 'sample', credentialRef: 'primary',
  capabilities: ['chat'], cache: 'read-write', maxInputTokens: 1000,
  maxOutputTokens: 64, timeoutMs: 10000,
}
const request = {
  model: route.id, provider: route.provider, upstreamModel: route.upstreamModel,
  stream: false, tools: false, structuredOutput: false,
}
const lock = lockRoute(route, request, new OfflineCatalog(fixtureCatalog), Date.UTC(2026, 1, 1))
const decision = priceAttempt(lock, {
  dispatched: true, outcome: 'completed',
  usage: {
    inputTokens: 100, cacheReadTokens: 60, cacheWriteTokens: 10,
    outputTokens: 12, reasoningTokens: 4,
  },
})
// decision.providerCostMicros === 180
```

The fixture is synthetic. For a real endpoint, supply a reviewed `PriceSnapshot`
and the exact credential binding in the trusted host. Each entry selects a
provider, upstream model, region, tier and inclusive input threshold. Overrides
take precedence over reviewed rates and imported rates at the same threshold.
Within a version, the smallest threshold covering total input determines all
rates for the attempt. Snapshots have a half-open validity window in epoch
milliseconds. Preserve the selected version through settlement.

Rates are decimal USD strings per million tokens. One token at USD 1 per
million costs one USD micro. Arithmetic retains 24 decimal places and rounds
the total once, half up. `priceCeiling` rounds upward and checks every reachable
context tier against the most expensive permitted input and output categories.
A reservation is never an invoice.

`normalizeUsage(usage, 'disjoint')` accepts ordinary input separately from reads
and writes. Normalized input includes both. Reasoning is a subset of output.
Separate TTL rates require a complete write split. Specify `cache: 'none'` or
`'read'` only when the endpoint guarantees the excluded billing units cannot
occur. Missing counters or contradictory evidence leave an unresolved attempt.

A trusted route's `report` describes the unit, payer, inclusions, zero policy
and variance tolerances. An upstream amount with `authority: 'provider'` takes
precedence over the calculation when verified. A derived proxy amount is
comparative evidence only. Raw user metadata never sets an amount.

## Embed a meter

Pass `languageModelMeter(authority)` to the Vercel runner's `withMetering`
method. The `AttemptAuthority` is scoped to the authenticated caller. Its
`admit` must check all applicable budgets, register identity and pin the route
in one transaction. `beforeDispatch` persists intent. The provider runs outside
the transaction. `commit` reads the pinned attempt, settles usage, accounts
for holds and enqueues any event together. A lost acknowledgement must be
recoverable by attempt ID. The optional second argument to
`languageModelMeter` produces a fresh idempotency key and fingerprint per
step. Reusing the same key across an agent tool loop prevents the next step.

## Verify

From this package run `bun run build`, `bun run test` and
`cd test && bun run test`. All price fixtures and the generated RPC application
run locally with no provider credentials.
