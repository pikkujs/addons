---
'@pikku/addon-valkey': minor
---

The app's rate limits run on Valkey too: with `VALKEY_URL` set, the platform services also give it a `rateLimitService`, so every process counts together, counts survive a restart, and what a limit turned away is counted. Needs `@pikku/core` 0.12.181 or later.
