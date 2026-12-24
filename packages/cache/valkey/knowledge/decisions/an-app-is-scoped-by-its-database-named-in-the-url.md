---
type: decision
title: An app is scoped by its database, named in the URL
description: one URL per stage, `/<db>` in its path, with a user locked to that database; no key prefix, no query options
tags: [valkey, cache, isolation, acl]
---

# An app is scoped by its database, named in the URL

Owner decision, 2026-12-22, for Pikku Studio, where every local stage and every dev runtime shares one Valkey.

Key prefixes enforced by ACL key patterns (`~<prefix>:*`) do not isolate apps: commands that return key names or
counts (`SCAN`, `RANDOMKEY`, `DBSIZE`, `INFO`) ignore key patterns, so one app could list another's keys. ioredis can
take a `keyPrefix` from the URL's query, but the server does not enforce it and ioredis does not prefix `SCAN`/`KEYS`
patterns.

Valkey 8.1+ ACLs lock a user to databases (`resetdbs db=<n>`). Verified on Valkey 9.2.2: a user locked to database 5
is refused a connection to `/6`, `SELECT 6`, `SWAPDB`, `MOVE` and `COPY … DB 6` (`NOPERM No permissions to access
database`), while its `SCAN`, `DBSIZE` and `FLUSHDB` see only database 5. Databases are nearly free: 10,000 cost
about 80 KB.

So the addon reads one URL and nothing else, and leaves Pikku's services on their default prefixes inside that
database. What it rules out: two apps sharing one database by prefix.

Limits that remain: the memory cap and eviction are server-wide, so one app's cache can evict another's.
