# Gateway benchmark plan

The first question for operators is how many successful Chat requests a
gateway can sustain **with accounting enabled** before small streams slow
down or charges diverge. Measure that separately from peak proxy throughput.
The [existing Pikku results](QUALIFICATION.md#performance-sample) cover
in-process execution and SQLite contention. The HTTP comparison below is
planned. No head-to-head results have been collected.

## What other gateways measure

These are author-reported experiments reviewed on 22 December 2026.
The timing boundaries, feature sets and hardware differ across studies.

| Project | Published workload | What the numbers mean |
| --- | --- | --- |
| [Bifrost](https://docs.getbifrost.ai/benchmarking/getting-started) | Mock OpenAI at 5,000 requests/s on two EC2 sizes. The [medium](https://docs.getbifrost.ai/benchmarking/t3.medium) and [xlarge](https://docs.getbifrost.ai/benchmarking/t3.xl) tests also change response size from roughly 1 to 10 KB. | The reported 59 and 11 µs exclude HTTP and JSON marshaling. Queueing, key selection, parsing, memory and full request latency are reported separately. Both hardware and payload changed. |
| [LiteLLM](https://docs.litellm.ai/docs/benchmarks) | A four-worker pod with a virtual key, PostgreSQL, Redis and spend tracking. Locust sends 100, 150 and 200 requests/s with 20% streaming. A separate 33-pod test uses 50K–100K-token prompts and 50% streaming. | In the single-pod test, regular request p99 overhead rose from 47 to 651 ms across the sweep, despite zero failures. The overhead header excludes stream completion. Client time to first token and full latency need separate measurements. |
| [Agentgateway peak](https://agentgateway.dev/blog/2026-06-26-benchmarking-agentgateway-vs-litellm/) and [fixed load](https://agentgateway.dev/blog/2026-06-26-benchmarking-agentgateway-vs-litellm-part-2/) | Fortio, 32 connections, a 1 KB request and an immediate OpenAI mock. Three seconds uncapped, then a separate 30 seconds at 3,000 requests/s. | The first run measures burst capacity. The second compares latency percentiles, CPU and memory at equal demand. The [Rust-mode comparison](https://agentgateway.dev/blog/2026-08-13-benchmarking-agentgateway-vs-litellm-rust-mode/) uses Anthropic Messages and 900 requests/s for its fixed run. Keep those results separate. |

### Reusable tests

- [Bifrost's Vegeta harness](https://github.com/maximhq/bifrost-benchmarking)
  varies arrival rate or concurrent users, payload size, provider delay,
  throttling and failures. Its [comparison report](https://www.getmaxim.ai/resources/benchmarks)
  separates a 500 requests/s comparison from a 60 ms mock and the 5,000
  requests/s Bifrost stress test. [Select the target explicitly](https://docs.getbifrost.ai/benchmarking/run-your-own-benchmarks)
  because the default sweep can call real OpenAI.
- [LiteLLM's benchmark kit](https://github.com/BerriAI/ai-gateway-bench)
  checks stream timing and integrity, tool arguments, long prompts blocking
  short turns, rotating keys, errors and memory growth. Its [cluster study](https://docs.litellm.ai/blog/better-benchmarks)
  runs the same request sequence against a direct mock and each gateway,
  with separate feature configurations and checks for late load generation.
- [Agentgateway's Fortio scripts](https://github.com/linsun/litellm-agw-perf)
  provide a compact proxy baseline. Its [inference routing study](https://agentgateway.dev/docs/kubernetes/latest/documentation/llm/inference/benchmarking/)
  compares routing across eight vLLM servers to Kubernetes Service balancing.
  Prefix reuse and token scheduling belong in a separate model-serving test.

## Proposed HTTP comparison

Start with a deterministic OpenAI Chat mock in its own process. Bind to a
private test network, use dummy credentials and disable external fallback.
Replay one seeded request sequence directly and through each gateway on
identical resources. Validate the target and count upstream calls before
applying load. Pin versions, including LiteLLM's execution mode.
Choose a latency budget and error allowance before the run. Report the
highest sustained rate meeting both across all trials with reconciled
accounting. Without those budgets, publish the curves and avoid a capacity
claim.

| Run | Load and fixture | Question |
| --- | --- | --- |
| Burst and fixed rate | 32 keep-alive connections, 1 KB buffered Chat, immediate mock. Run uncapped for 3 s, then 30 s at a rate all targets sustain. Try 3,000 requests/s separately if capacity allows. | What peak can the proxy reach, and what does equal traffic cost? |
| Sustained accounting | 80% buffered and 20% SSE, 200 ms provider delay, 37 content chunks spaced 15 ms apart for streams. Warm up 60 s and measure 5 min at each of 100, 150 and 200 requests/s. Step down if the first point saturates. | Where does tail latency rise? Repeat with one hot tenant and with independent tenants at the same aggregate rate. |
| Large inputs and agents | Vary request and response bytes independently. Mix short streams with 1K, 10K and 100K-token prompts within configured limits. Stream a tool call, reassemble its arguments and return a result. | Does a large request delay small turns? Does each tool execute once? Record rejected sizes separately. |
| Faults and recovery | Inject 429, 500, disconnects, slow consumers, revoked keys, budget exhaustion and a worker restart. Use a separate run for each failure. | Do denials avoid dispatch? Do interrupted attempts retain enough evidence for settlement or explicit reconciliation after restart? |

### Reporting rules

1. Publish a feature matrix for authentication, limits, logging, storage,
   retries, caching and settlement. Keep Pikku's durable admission and
   settlement enabled. Label any unmatched proxy-only results separately.
2. Record client, gateway, mock and database placement, core and memory
   limits, cold start, workers and connections. Compare one and two local
   workers first. Test separate hosts with shared PostgreSQL independently.
3. Repeat each point at least three times. Retain per-run results including
   offered, started, completed and failed requests/s, timeouts, rejections,
   status codes and load-generator scheduling delay. Discard comparisons
   where the generator itself dropped load. Show overloaded gateways.
4. Report client p50/p95/p99 for first byte, first nonempty text, inter-chunk
   gaps and completion. Validate the terminal event and usage. Show direct
   and proxied distributions together. A difference of matching percentiles
   is a comparison between runs, never a per-request timing. Track internal
   queue, admission, SQL and settlement durations independently.
5. Report CPU time per successful request, idle and peak RSS, memory growth,
   tokens/s and cost per request. Compare upstream attempts, accepted usage,
   pending holds and settled micros against the fixture oracle after drain.
   Flag duplicate dispatch, missing evidence, unexpected holds, cross-tenant
   writes and any unexplained cost difference even if every HTTP status is 200.
