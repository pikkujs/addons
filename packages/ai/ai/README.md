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

## Persist usage in the host

Wire the addon as `ai`, then run `pikku all`, `pikku db generate` and
`pikku db migrate` in the host. The addon exports the declaration in
`db/tables.ts`. A remote consumer uses `wireRemoteAddon` and installs
the package as a development dependency. It owns no gateway tables.

```ts
import { createGateway } from '@pikku/addon-ai/database'
import { languageModelMeter } from '@pikku/addon-ai'

const aiGateway = createGateway(kysely, {
  installationId: 'primary',
  writerId: 'deployment-1',
})
// In trusted local setup, once per tenant
const { token } = await aiGateway.bootstrap({
  tenantId: 'example',
  subjectId: 'operator',
})
const account = await aiGateway.connect(token)
await account.importPrices({ idempotencyKey: 'import-1', snapshot })
await account.activatePrices({
  idempotencyKey: 'activate-1',
  version: snapshot.version,
  expectedVersion: null,
})
await account.putRoute({ idempotencyKey: 'route-1', route, expectedRevision: 0 })
await account.createBudget({
  idempotencyKey: 'limit-1',
  rule: { id: 'daily', period: '1d', enforcement: 'reserved',
          limitMicros: 5000000, maxConcurrent: 4, model: route.id },
})
// The host supplies a verified upper bound for the selected provider.
const metered = runner.withMetering(
  languageModelMeter(account, undefined, measureProviderInput)
)
```

For automatic bootstrap use `ensureOwner` instead of the two setup calls.
The trusted vault must atomically keep and return one winning secret per
installation and tenant, even when replicas start together. Keep the vault
and database together when restoring a backup.

```ts
const owner = await aiGateway.ensureOwner(
  { tenantId: 'example', subjectId: 'operator' },
  candidate => vault.getOrCreate('primary/example/owner', candidate)
)
```

A crash after the vault write is safe to retry. An existing tenant rejects
a lost, revoked or unrelated credential. Do not mount bootstrap or the
keeper on a network route. Keep this account private to provisioning code.

Use `await aiGateway.manage(trx, ownerToken)` inside a host database
transaction to change policies and ownership together. Only the original
provisioning account can open this handle. It deliberately omits dispatch
and delivery. Complete the transaction before returning any issued secret.

For permanent account closure, first reconcile all events and save their
count. Call `manager.retire({ through: count, reason, idempotencyKey })` in
the closure transaction. Any new event, live or unresolved attempt, or
unhandled publication blocks retirement. A commit fences every credential
and preserves the audit trail. A rollback keeps the account active.

`kysely` uses the host's camel-case mapping and an existing SQLite or
PostgreSQL connection. Use one stable installation ID. Replicas of the active
deployment share a writer ID. Changing the ID in configuration alone fences
that replica. Store the bootstrap token securely and issue narrow keys for
inference. Use a fresh account per authenticated request. The model ID,
provider and upstream model must match the SDK selection. The host resolves
the credential reference to a trusted provider factory.

Return `aiGateway` from the host singleton factory. In authentication
middleware set the request's initial session from
`await aiGateway.authenticate(bearer)`. The binding is process-local.
Authenticate again on each request. The `ai:getBudgetStatus` function takes
only `{ model }` and requires `gateway:budgets:read`. See
`test/src/budget.wiring.ts` for HTTP and CLI bindings. MCP exposure is opt-in.

Periods `1d`, `7d` and `30d` roll by hours. `1mo` follows UTC calendar
months. Reserved limits use the largest feasible charge up front and
release the difference on settlement. A reserved paid dispatch needs a
verified input bound. In the Vercel runner, pass a trusted provider counter as
the third argument to `languageModelMeter`. It receives the final prompt,
tool schemas, tool choice and response format, plus the approved route.
Include provider formatting overhead and refuse any input you cannot bound.
Only the count reaches the database service. Other trusted transports provide
the bound directly to `account.beforeDispatch(attempt, upperBound)`. Settled limits admit while committed
spend plus holds is below the limit. Accepted concurrent calls may overshoot.
Unknown outcomes retain reservations and count against concurrency even
after rollover. A rules edit counts historical matching usage. Aliases using
the same billing target share its model limits.

## Provision a shared allowance

Use a tenant operator account with `gateway:policies:manage`. This policy
counts earlier matching spend and stays in force across key rotations.
The revision is zero on creation. Replace only this policy's desired
state with its last observed revision on each subsequent change.

```ts
const policy = await operator.applyPolicy({
  externalId: 'project-support', subject: 'project:42',
  expectedRevision: 0, idempotencyKey: 'support-v1',
  allowModels: ['demo'],
  budgets: [
    { id: 'daily', period: '1d', enforcement: 'settled', limitMicros: 5000000 },
  ],
})
const key = await issuer.createKey({
  externalId: 'support-worker', idempotencyKey: 'support-worker-v1',
  subjects: ['project:42'], requirePolicies: ['project:42'],
  allowModels: ['demo'],
  scopes: ['gateway:inference:invoke', 'gateway:models:read', 'gateway:budgets:read'],
})
```

An issued secret is returned once. On a lost response use the same
idempotency key to recover the ID, then rotate. Overlap is optional and
limited to five minutes. Revocation is terminal. Admissions and new reads
recheck the current revision, issuer grants and required policies in the
database. Already dispatched work can still settle.

Only the bootstrap identity can assign tenant authority. A delegated
issuer can grant a subset of its session, with the same subjects and
agent identity, within its lifetime. Share allowances through subjects.
A key with an individual spending cap cannot use delegated credentials
to bypass the cap. A policy's model list intersects other applicable lists.
An empty list forbids all models.

## Choose a transport

With a compatible Pikku CLI, `pikku enable ai` generates the embedded
binding. Select `scaffold.ai.http`, `rpc`, `mcp` or `cli` to enable read
bindings. The five read operations are `listModels`, `getModelCapabilities`,
`estimateCost`, `getBudgetStatus` and `getUsageSummary`. `budgets: false`
omits the budget read from these bindings. All applicable limits still
govern admission. Management functions stay private to authorized local
RPC callers. Edits take an idempotency key. A repeat with different input
is a conflict.

A remote consumer sets `scaffold.ai` to `{ "remote": true }` and configures
`PIKKU_AI_URL` and the `PIKKU_AI_TOKEN` secret. Its server-side RPC calls
use that credential. The remote host owns accounting and delivery.

## Verify

From this package run `bun run build`, `bun run test` and
`cd test && bun run test`. All price fixtures and the generated RPC application
run locally with no provider credentials. In `test` run `bun run test:schema`
to verify host migrations. Set `PIKKU_AI_TEST_PG` to a disposable loopback
PostgreSQL instance to include PostgreSQL. The migration verifier needs
permission to create temporary databases. Both test paths use isolated names.

Set `PIKKU_AI_TEST_WEBHOOK=1` to exercise the real queue worker against a
loopback HTTP receiver. It returns 503 and then 204. The replica tests use
independent Node processes, shared database state and real process termination.
They check four concurrent workers, key changes, calendar rollover, late usage
and five termination points. A pool of 1,000 micros admits three concurrent
300-micro holds in reserved mode. In settled mode four calls already in flight
can cost 1,200 micros in total when concurrency is four.

## Operate the ledger

The host schedules `sweepExpired({ limit: 50 })` for each tenant. Expiry before
dispatch releases the hold. Ambiguous acceptance emits `usage.unresolved`
and retains the hold. Match the attempt to provider evidence before calling
`reconcileAttempt` with a revision, idempotency key, evidence reference and
reason. The allowed actions are `settle`, `write_off` and `adjust`. Adjustments
append `usage.adjusted` with a signed delta and a link to the original event.
A write-off is explicit and has no payable amount. Keep the event history.
Use one stable `evidenceRef` per immutable report line revision. Reusing an
upstream request ID on a different attempt flags the conflict for review.
Only the bootstrap principal retains recovery access to historic work after
a tenant-wide model restriction. The restriction applies to all new calls.

Read `listUsageEvents({ after, limit })` with `gateway:usage:export`. Process
a full page before advancing `nextCursor`. The next page stays within the
snapshot until `hasMore` becomes false. The saved cursor then picks up new
commits. A cursor expires after seven days. Restart with the same filters and
deduplicate on installation ID and event ID. Reject a conflicting duplicate.

For callbacks enable `scaffold.webhook`. Supply `webhooks.service` with the
host’s Pikku webhook singleton and `webhooks.resolve(tenantId, ref)` with a
trusted lookup returning `{ id, url, secret }` or `undefined`. Resolve a
high-entropy signing key of at least 32 characters from the host secret store
and restrict outbound destinations. Configure `putWebhook` with the destination
reference, event names and expected revision. The addon persists event and
handoff in one transaction. Run `drainPublications({ limit: 50 })` on a worker.
Pikku signs the envelope and owns queue delivery and HTTP retries. Use
`KyselyWebhookService` for delivery history. Monitor `accountingHealth()`
and `listDeliveries`. Replay a quarantined handoff after fixing its cause.

Verify the original bytes with `verifyUsageWebhook` before consuming the
event. Allow old and current keys during rotation. A replay signs a new
timestamp for the same event. Use the same durable receipt path for callbacks
and feed reads. Only acknowledge after the event or inbox entry commits.

## Run the standalone host

The [Bun gateway](gateway/README.md) mounts this addon in a separate process.
It includes a private operator CLI, independent inference and management
listeners, and a [compatibility and benchmark report](gateway/QUALIFICATION.md).
The optional installation callback `routeAvailable` restricts discovery and
admission to targets bound on this host. Leave it unset for ordinary embedded
operation. Use `writerCheckpoint` and `transferWriter` only from a trusted
provisioning process with the current owner credential.
