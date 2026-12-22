# Pikku AI gateway

Run the [AI addon](../README.md) in a standalone Bun process. The host
uses the same generated tables, admission transaction, accounting feed and
Pikku functions as an embedded installation. Use one settlement authority
for each call. A runner pointed at this gateway leaves client metering off.

## Build and verify

From the addons repository with Bun 1.5.0 and Node 26, run

```sh
bun install --frozen-lockfile --ignore-scripts
cd packages/ai/ai
bun run build
cd gateway
bun run pikku
bun run verify
```

The executable is `dist/pikku-gateway`. Verification uses disposable local
databases. [Qualification](QUALIFICATION.md) describes the client matrix,
additional test switches, limits and benchmark.

## Try a local model

Start with a new private data directory. This example expects a local
OpenAI-compatible Chat server at port 8080 with model `local-test`. Edit
`example.json` or the copied file to match the server before adding the route.
Use an operator account with exclusive access to this directory.

```sh
umask 077
D=$(mktemp -d)
cp example.json "$D/gateway.json"
G=./dist/pikku-gateway
"$G" init "$D"
"$G" bootstrap "$D" demo
jq '{route:.bindings[0].route,expectedRevision:0,idempotencyKey:"route-1"}' "$D/gateway.json" |
  "$G" rpc "$D" demo putRoute
echo '{"externalId":"local-client","subjects":["developer"],"allowModels":["local"],"scopes":["gateway:models:read","gateway:inference:invoke"],"idempotencyKey":"issue-1"}' |
  "$G" rpc "$D" demo createKey > "$D/client.json"
"$G" serve "$D"
```

Use the `secret` in the protected client file as the bearer key. Store it
in a secret manager and delete the temporary client file. A repeated issue
returns the original ID without the secret. Use `rotateKey` for a lost key.
Keep owner files restricted to provisioning and recovery. The inference
process can run without owner files. The CLI starts with no automatic dotenv
or bunfig loading.

The default SQLite file is `gateway.db` in the data directory. For PostgreSQL
set `postgresEnv` to an environment variable **name** whose value is the
operator-managed database URL. Run `init` once against a fresh database.
For existing deployments apply reviewed migrations for the addon and
Pikku webhook tables. Use `check` to verify startup without creating tables.
It does not verify tenant ownership. Use `checkpoint` for that check.

## Configure a metered route

Keep the full route in both the binding and the versioned database entry.
The host checks tenant, alias, upstream model, provider, capabilities,
credential reference, limits and payer together. A mismatch or missing
secret removes the model from discovery and prevents admission. Stage the
binding before switching the route. Changes to the config file require a
restart. Price activation, keys and budgets use the database immediately.

- Supply an HTTPS base URL ending in the provider API prefix, an
  `apiKeyEnv` name and a reviewed, priced route with mode `metered` and payer
  `byok` or `managed`. Use `importPrices`, `activatePrices` and `putRoute`
  through the local RPC command. The synthetic fixture catalog is for tests.
- A reserved budget requires a trusted input bound. Set `inputLimit` only
  when the selected server enforces that maximum before billing, including
  all framing and tools. Leave it unset for unverified backends. The host
  refuses reserved dispatches without a bound. It has no built-in tokenizer.
- Forwarding uses the selected protocol. To translate buffered Responses
  text through the Vercel OpenAI Chat adapter, set `adapter` to `vercel-chat`
  and declare only `["responses"]`. Local mode permits only loopback targets.
- Configure optional `webhooks` entries with `tenantId`, `reference`, signing
  key `id`, HTTPS `url` and `secretEnv`. Use a signing secret of at least
  32 characters and register the reference as `destinationRef` via
  `putWebhook`. The process checks an exact destination per tenant.

## Inference HTTP

The default listener is `http://127.0.0.1:8787`. Supply a scoped client
credential in `Authorization: Bearer …`. The listener rejects tenant
administrators and provisioners. JSON requests are limited to 1 MiB.
Disable automatic retries. Set an `Idempotency-Key` for each logical call.

| Method and path | Request |
| --- | --- |
| GET /v1/models | Optional `after` cursor, up to 100 aliases |
| GET /v1/model-capabilities/{model} | URL-encoded alias |
| GET /v1/budget-status | `model` query parameter |
| POST /v1/cost-estimates | `model`, `inputTokens`, `outputTokens` |
| POST /v1/chat/completions | `model`, `messages`, optional `stream` |
| POST /v1/responses | `model`, `input`, optional `instructions` and `stream` |

The gateway overrides the upstream model and authorization. Body metadata
may contain legacy agent and run labels. The gateway drops them and derives
attribution from the key. Responses include `X-Request-Id`. Buffered success
includes `X-Gateway-Cost-Micros`. Treat the accounting feed as authoritative.
A matching retry returns HTTP 409 with a pending or existing receipt, never
stored output. A changed input under the same key returns an idempotency
conflict. A 402 blocks admission. A 502, 503 or 504 can follow dispatch.
Reconcile uncertain results before retrying. Streaming output may be
partial. Require a final Chat finish reason and `[DONE]`, or inspect the
terminal Responses status.

## Local operations and management RPC

`pikku-gateway rpc DATA_DIR TENANT OPERATION` accepts one JSON input on
stdin. The [operation list](src/admin.ts) binds to the generated Pikku RPC
contract. Mutations require stable idempotency keys and applicable expected
revisions. Keep financial corrections, routes, key issuance and writer
transfer local. A tenant can have multiple scoped observers.

An optional `adminPort` binds to loopback independently of inference. Issue a
separate key with `authority: "tenant"` and only the requested read scopes.
Use the management origin as `PIKKU_AI_URL` and this key as `PIKKU_AI_TOKEN`
in a Pikku consumer with `scaffold.ai.remote` enabled. An example wire call
is `POST /rpc/listModels%40v1` with JSON `{"rpcName":"listModels@v1","data":{}}`.
The other allowed operations are `getModelCapabilities`, `getBudgetStatus`,
`estimateCost` and `getUsageSummary`. The remote contract, scope and object
permissions all apply. Use a protected TLS proxy for off-machine access.

Schedule `maintain DATA_DIR TENANT` for every tenant. Each call sweeps
expired work, drains up to ten configured publications and reports health.
Pikku's Kysely webhook service signs and records delivery. Its worker runs
inside the publication lease. Failed handoffs return to the durable outbox
with backoff. Receivers must verify signatures and deduplicate by event ID.
Monitor expired attempts, unresolved cost, pending and quarantined events.
Use `listUnresolvedAttempts` and `reconcileAttempt` with independent evidence.
Never obtain evidence by making another inference call.

## Transfer and rollback

1. Preserve the installation ID and the existing shared database. Freeze
   policy changes, stop new admissions, drain requests and finish delivery
   leases. Sweep expired work. Compare the feed cursor, totals, held amounts
   and pending publications. Back up the database and owner vault together.
2. Run `checkpoint DATA_DIR TENANT` on the active writer. Submit this exact
   object as `expected` to `transfer DATA_DIR TENANT` on stdin, alongside a
   fresh `nextWriterId`, a unique `idempotencyKey` and a `reason`. The
   transaction refuses live work, stale checkpoints and reused writer IDs.
3. Configure the receiving replicas with the new ID. Verify the checkpoint,
   feeds, active grants and balances before opening traffic. The previous
   replicas are fenced. A lost transfer acknowledgement can be replayed
   from the new writer with the same input.
4. Roll back by draining and transferring to another unused ID. For backup
   restoration, isolate all old processes and copies first. A writer fence
   operates within one database. Separate writable copies can diverge.

## Container

Run `bun run bundle` and then `docker build -t pikku-gateway:local .` from
this directory with a local Docker builder. The build context contains
only the bundle and Docker metadata. Mount the private directory at
`/data` with ownership matching the runtime UID (default 1000). To use
container port forwarding set `listen` to `0.0.0.0` on an isolated network,
restrict the host binding and terminate TLS before the gateway. The
management listener stays on loopback. A local upstream on loopback must
share the network namespace. The image defaults to `serve /data`.
