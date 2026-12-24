# @pikku/addon-greptime

## 0.1.1

### Patch Changes

- cdaeedd: Filter root spans by their completion time before applying the row limit so incident scans can include slow requests.

## 0.1.0

### Minor Changes

- 6c007fc: Core 0.12.171 removed contributors, so the addon no longer provides one. `createGreptimeContributor`, `greptimeTelemetry` and the `./.pikku/contributors/*` export are gone. Build the store with `createGreptimeTelemetry(env)` in `pikkuServices` and call `startGreptimeTelemetry(store, logger)` from `pikkuServerLifecycle`; `stop()` stops retention and closes it. Adds `GreptimeTelemetryStore.rootSpans` (same implementation as #66).

### Patch Changes

- 9ab77c6: Ships German (`de`) translations of the addon's titles, descriptions and secret, variable and credential names in `i18n/de.json`.

## 0.0.1

### Patch Changes

- bb58518: Add the GreptimeDB telemetry store addon: it provides the `telemetryStore` service for Pikku Studio through a contributor (OTLP writes, SQL reads). Needs `@pikku/core ^0.12.158` and `@pikku/cli ^0.12.212`.
