---
"@pikku/addon-mysql": patch
"@pikku/addon-stripe": patch
"@pikku/addon-ollama": patch
---

- mysql: optional `allowPublicKeyRetrieval` in `MYSQL_PARAMS` for `caching_sha2_password` servers without TLS (mysql2 3.27).
- stripe: declares the `STRIPE_API_URL`, `ENVIRONMENT_ID` and `FABRIC_STAGE_ID` variables it already read, which scoped variables now require.
- ollama: ported to AI SDK 7 (`maxOutputTokens`; usage mapped from `inputTokens`/`outputTokens`). `mode` on generate-object is accepted but ignored, since the SDK dropped it.
