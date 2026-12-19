---
"@pikku/addon-greptime": minor
---

Core 0.12.171 removed contributors, so the addon no longer provides one. `createGreptimeContributor`, `greptimeTelemetry` and the `./.pikku/contributors/*` export are gone. Build the store with `createGreptimeTelemetry(env)` in `pikkuServices` and call `startGreptimeTelemetry(store, logger)` from `pikkuServerLifecycle`; `stop()` stops retention and closes it. Adds `GreptimeTelemetryStore.rootSpans` (same implementation as #66).
