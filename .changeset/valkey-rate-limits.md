---
'@pikku/addon-valkey': minor
---

The app's rate limits run on Valkey too: with `VALKEY_URL` set, the platform services also give it a `rateLimitService`, so every process counts together and counts survive a restart.
