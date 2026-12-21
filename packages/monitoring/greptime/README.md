# @pikku/addon-greptime

A GreptimeDB store for Pikku Studio's telemetry. It is an addon with no functions:
the app wires it so it shows as installed, builds the `telemetryStore` service (a
`TelemetryStore` from `@pikku/core/telemetry-store`) in its own `pikkuServices`, and
starts it from its own `pikkuServerLifecycle`.

```ts
wireAddon({ name: 'greptime', package: '@pikku/addon-greptime' })
```

```ts
import {
  createGreptimeTelemetry,
  startGreptimeTelemetry,
} from '@pikku/addon-greptime/store'

export const createSingletonServices = pikkuServices(async (config) => ({
  // ...
  telemetryStore: createGreptimeTelemetry(process.env),
}))

export const serverLifecycle = pikkuServerLifecycle({
  beforeStart: ({ telemetryStore, logger }) =>
    startGreptimeTelemetry(telemetryStore, logger),
})
```

`createGreptimeTelemetry` only builds the store (no network) and throws when it is not
configured. `startGreptimeTelemetry` pings GreptimeDB, creates the database and, when
`PIKKU_GREPTIME_RETENTION_DAYS` is set, starts the retention job. The store's own
`stop()` stops retention and closes it; `stopSingletonServices` calls it.

| Variable                                         |                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `PIKKU_GREPTIME_URL`                             | required, the address of GreptimeDB; https unless it is this machine, no credentials inside it    |
| `PIKKU_GREPTIME_USER`, `PIKKU_GREPTIME_PASSWORD` | both or neither; required when the host is not this machine                                       |
| `PIKKU_GREPTIME_DB`                              | database, default `pikku` (created on start); lowercase, up to 63 characters, not a reserved name |
| `PIKKU_GREPTIME_TTL`                             | retention applied when the database is created, e.g. `14d`                                        |
| `PIKKU_GREPTIME_TIMEOUT_MS`                      | per request, a whole number from 1 to 120000, default 5000                                        |

Without `PIKKU_GREPTIME_URL` the app refuses to start; there is no in-memory fallback.

For incident scans, `rootSpans` accepts a `completed` interval in milliseconds
alongside the request start range. Both include `since` and exclude `until`.
Greptime applies them before the row limit and rounds duration to the nearest
millisecond as it does when returning the span.

Writes go in as OTLP/HTTP, reads come out as SQL over HTTP. To run the real-database
tests, start a GreptimeDB v1.3.0 (`greptime standalone start`, OTLP on) and run
`GREPTIME_URL=http://127.0.0.1:4000 bun test test/unit`; the header of
`test/unit/greptime-store.conformance.test.ts` has the config.
To also run the acceptance app against a real binary: `GREPTIME_BIN=/path/to/greptime bun run test`.
See `knowledge/` for what the store does about GreptimeDB's behaviour.
