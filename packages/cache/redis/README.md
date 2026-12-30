# @pikku/addon-redis

Redis cache, data structures, and pub/sub.

## Functions

**Keys:** `keyGet`, `keySet`, `keyDelete`, `keyIncr`, `keys`, `info`
**Hashes:** `hashGet`, `hashSet`, `hashGetAll`, `hashDelete`
**Sets:** `setAdd`, `setMembers`, `setRemove`, `setIsMember`
**Lists:** `listPush`, `listPop`, `listLength`, `listRange`
**Pub/Sub:** `publish`, `subscribe`

## Secrets

`REDIS_PASSWORD` — Redis authentication password (string, optional)

## Dependencies

- ioredis

## The app's own cache

To keep the app's `cache` in Redis, use [`@pikku/addon-valkey`](../valkey). It works with any Redis-protocol server and needs no code.
