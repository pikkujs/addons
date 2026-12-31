# @pikku/addon-valkey

The app's `cache` and rate limits on [Valkey](https://valkey.io) or any Redis-protocol server, from one URL:

```
VALKEY_URL=redis://<user>:<password>@<host>:<port>/<db>
```

The database number in the path is the app's whole keyspace. A host that gives each stage its own database, and
each stage a user locked to it (Valkey 8.1+ ACL `db=<n>`), isolates the stages with nothing else to configure: the
app needs no prefix or namespace of its own, and `SCAN`, `DBSIZE` and `FLUSHDB` only ever see that stage's keys.

## Use it without changing the app

```bash
pikku dev --platform-services @pikku/addon-valkey/platform-services
pikku deploy plan --platformServices @pikku/addon-valkey/platform-services
```

With `VALKEY_URL` set the app's `cache` is Pikku's `RedisCacheService` (`pikku:cache:<key>` in the URL's database) and
its `rateLimitService` is Pikku's `RedisRateLimitService`; without it the module returns nothing and the app keeps its
own. The addon must be in the project's
dependencies, so the module resolves the project's `@pikku/core`.

## Use it from the app's own services

```ts
import { createValkeyServices, stopValkeyServices } from '@pikku/addon-valkey/services'

const { valkey, cache, rateLimitService } = await createValkeyServices(process.env.VALKEY_URL!)
```

## Rate limits

The app's [rate limits](https://pikku.dev/docs) are then counted in one place, however many processes it has, and
survive a restart. This part needs Valkey, or Redis 7 and later, and a login that may use `FUNCTION` and `FCALL`.

- What a limit turned away is counted by the hour, in the same step as the refusal, so a call that is let through costs
  nothing extra. `rateLimitService.refusals({ since })` lists it.
- While the server is away, a call with a rate limit is refused with a 503. Set `onStoreError: 'allow'` on the limit to
  let calls through instead.
- A server that evicts keys when its memory is full may forget a count early, which lets that caller start again.

## Connection rules

- `redis://`, `rediss://` (TLS), `valkey://` and `valkeys://`. A host that is not this machine needs a password and TLS.
- No query string: the database is the only scope. No error ever contains the URL.
- The ready check (`INFO`) is off, because a user locked to one database is not given `INFO`. Commands fail fast
  rather than queueing while the server is away.
