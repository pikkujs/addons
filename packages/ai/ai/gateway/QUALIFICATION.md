# Gateway qualification

## Scope and compatibility

The tests use synthetic requests and local storage. No live commercial
provider, hosted subscription, payment service or production traffic was
used. The standalone host is opt-in. Keep unqualified workloads on their
existing path.

| Surface | Evidence and limits |
| --- | --- |
| Chat Completions | Buffered and SSE text, multiple turns, one choice, Chat tool calls and results, streamed arguments, bounded JSON schemas. A finish reason alone cannot complete a stream. |
| Responses | Buffered and SSE text, instructions, function calls and results, structured output, completed, failed and incomplete events. Storage is forced off. |
| Clients | 152 successful requests through the Vercel OpenAI SDK and Pikku runner, one provider hit and 170 USD micros per request. Four aliases exercise text, streaming, tools and schema output. Ten more exercise text and streaming. The runner adds eight buffered and streaming calls. |
| Client transports | Chat, Responses, forced-stream Responses with buffered reconstruction, and metered Responses with legacy attribution stripped. All aliases use synthetic OpenAI-compatible upstream data. This does not establish support for native Anthropic, Gemini or DeepSeek protocols or model behavior. |
| Stream integrity | 17 fixtures at 1 byte, 7 bytes and whole frames. Includes split UTF-8 characters, missing finish, usage-only tails, malformed JSON, unknown finishes, invalid tool arguments and late errors. Additional tests cover disconnect, backpressure, duplicate tool identities, conflicting argument deltas and unrecognized events. |
| Translation | Buffered text-only Responses through the Vercel OpenAI Chat adapter. Streaming, tools, structured output and developer-role conversions are refused on that adapter. |
| Cost | Both protocols check totals, cached reads and reasoning. Separate tests check reported cost, calculated cost, retry receipts and missing evidence. Actual provider usage formats require independent verification. |
| Local CPU | A llama.cpp completion using SmolLM2 135M Instruct Q4_K_M returned Paris. The test adapter wrapped CLI output and timing counters in a Chat response. A local usage event settled at zero cost. |
| Management | Generated Pikku RPC with five remote read operations. Provisioning, mutations, webhook replay, reconciliation and transfer remain local. |
| Persistence | SQLite and native PostgreSQL passed concurrent admissions, process recovery and writer transfer tests. Regenerating migrations left all 18 tables unchanged on both databases. The compiled executable verified a quiesced SQLite snapshot, restart and two writer changes. |

The default OpenAI-compatible contract excludes stored conversations,
background jobs, built-in tools, images, audio, embeddings, subscription
routing, cache lifetime pricing and automatic fallback. The host rejects
unknown input fields. Tool schemas accept primitive types, nested object
properties, arrays, required keys, enums and boolean additionalProperties.
Recursion, regular expressions and schema composition are out of scope.
The API has no general OpenAI compatibility guarantee.

## Reproduce

Run the [build steps](README.md) first. Use a disposable loopback PostgreSQL
server that permits test database creation. The addon suite creates isolated
schemas and tests simultaneous replicas and process death. The gateway
loopback test binds two temporary HTTP listeners. These tests are separate
from the in-process fixture suite.

```sh
# From packages/ai/ai/gateway
export PIKKU_AI_TEST_PG='postgresql://user:password@127.0.0.1:5432/postgres'
(cd ../test && PIKKU_AI_TEST_WEBHOOK=1 bun run test && bun run test:schema)
PIKKU_AI_TEST_LOOPBACK=1 bun run verify
LLAMA_COMPLETION=/path/to/llama-completion LLAMA_MODEL=/path/to/smol.gguf bun test ./test/local.test.ts
```

The [PR workflow](../../../../.github/workflows/ai-gateway.yml) includes
native PostgreSQL, loopback and an isolated container startup check.
All 89 database and integration tests passed locally, including native
PostgreSQL and webhook delivery. All 34 gateway tests passed, including
loopback HTTP cancellation and CPU inference. Local verification covered
the macOS binary and the Docker build's JavaScript input compiled from
an isolated directory. The [Linux run on 8de537ff](https://github.com/pikkujs/addons/actions/runs/51010586612)
passed the 30 addon tests, 89 integration tests and 33 gateway tests.
The local llama.cpp test was skipped in CI. The Linux binary passed
restore and rollback checks. The container built and ran `init` and
`check` with networking disabled. A multi-host trial remains open.

## Performance sample

See the [gateway benchmark plan](BENCHMARKS.md) for the Bifrost, LiteLLM
and Agentgateway methods and the proposed HTTP comparison.

Run with a local build of the Pikku branch that provides
`VercelAgentRunner.withMetering`. Each process authenticates against the
same SQLite WAL database and calls the same deterministic in-process fixture.
Embedded calls run the Vercel agent runner. Forwarded calls enter the Fetch
handler. Translated calls enter the handler and use the Vercel Chat adapter.
There is no network latency or model compute in this comparison.

```sh
export METERED_RUNNER=/path/to/pikku/packages/services/ai-vercel/dist/index.js
for trial in 1 2 3
do
  for workers in 1 2
  do
    WORKERS=$workers CONCURRENCY=4 REQUESTS=400 bun run bench
  done
done
```

The table gives the median of each metric over three runs on Darwin arm64
with Bun 1.5.0. Each run uses four warmup calls followed by 400 timed calls
at total concurrency four. All 12,000 timed calls reconciled. The benchmark
checks the count and total cost including warmup and rejects extra upstream
calls. CPU is summed process time. RSS is the sum of worker snapshots at
completion. The tenant update interval includes SQL compilation, driver
execution and any lock wait. It approximates contention. All latency and
CPU columns are in milliseconds.

| Workers | Path | Req/s | p50 | p95 | First text p50 | Tenant update p95 | CPU | RSS MiB |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | embedded | 858 | 4.18 | 7.6 | — | 0.05 | 713 | 127 |
| 1 | embedded-stream | 746 | 4.8 | 8.64 | 3.39 | 0.07 | 808 | 130 |
| 1 | forward | 1005 | 3.42 | 7.1 | — | 0.03 | 574 | 115 |
| 1 | forward-stream | 976 | 3.6 | 7.06 | 2.68 | 0.03 | 588 | 117 |
| 1 | translate | 985 | 3.56 | 7.12 | — | 0.03 | 595 | 118 |
| 2 | embedded | 529 | 6.76 | 11.2 | — | 0.62 | 1371 | 232 |
| 2 | embedded-stream | 597 | 6.4 | 9.21 | 4.68 | 0.55 | 1308 | 237 |
| 2 | forward | 797 | 4.78 | 7.16 | — | 0.48 | 947 | 212 |
| 2 | forward-stream | 803 | 4.81 | 7.24 | 3.43 | 0.44 | 912 | 218 |
| 2 | translate | 777 | 4.91 | 6.98 | — | 0.41 | 934 | 217 |

Two processes increased tenant update latency in every path. Forwarded
buffered throughput fell about 21% on the shared SQLite file. Single-worker
forwarded streaming ranged from 686 to 1,026 requests per second, so rerun
on the target hardware before making capacity decisions. Performance parity
and multi-host scalability remain unproven.
