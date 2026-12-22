# @pikku/addon-valkey

The app's `cache` on [Valkey](https://valkey.io) or any Redis-protocol server, from one URL:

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

With `VALKEY_URL` set the app's `cache` is Pikku's `RedisCacheService` (`pikku:cache:<key>` in the URL's database);
without it the module returns nothing and the app keeps its own cache. The addon must be in the project's
dependencies, so the module resolves the project's `@pikku/core`.

## Use it from the app's own services

```ts
import { createValkeyServices, stopValkeyServices } from '@pikku/addon-valkey/services'

const { valkey, cache } = await createValkeyServices(process.env.VALKEY_URL!)
```

## Connection rules

- `redis://`, `rediss://` (TLS), `valkey://` and `valkeys://`. A host that is not this machine needs a password and TLS.
- No query string: the database is the only scope. No error ever contains the URL.
- The ready check (`INFO`) is off, because a user locked to one database is not given `INFO`. Commands fail fast
  rather than queueing while the server is away.
