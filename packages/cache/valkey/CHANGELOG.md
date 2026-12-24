# @pikku/addon-valkey

## 0.2.0

### Minor Changes

- 7b6d712: New addon: the app's `cache` on Valkey or any Redis-protocol server, from one `VALKEY_URL` whose path names the database. `@pikku/addon-valkey/platform-services` gives an app the cache without changing it (Pikku's `RedisCacheService`), and `@pikku/addon-valkey/services` builds the same services from the app's own code. A host that gives each stage its own database and a user locked to it (Valkey 8.1+) isolates the stages.
