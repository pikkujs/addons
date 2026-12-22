---
'@pikku/addon-ai': patch
---

Introduce a provider-neutral AI addon with explicit route and payer checks, immutable price snapshots, exact token pricing, cache and reasoning accounting, and a per-attempt Vercel meter.

Use the host's Pikku database migrations on SQLite and PostgreSQL. Add tenant-scoped admissions, reservations, immutable usage events, durable webhook handoffs and a scoped budget status function.

Add bounded virtual keys, issuer checks, policy revisions, usage summaries and capability discovery. The optional MCP and remote interfaces offer five scoped read operations.

Add bounded usage exports, fenced expiry, audited settlement and correction, and signed event delivery through Pikku's webhook service. Verify concurrent workers and recovery on SQLite and PostgreSQL.

Support crash-safe local owner provisioning with a host vault shared across replicas. Let hosts issue keys and update ownership atomically, and retire only fully reconciled tenants.

Pin an inference alias inside admission, return idempotent usage receipts and support fenced writer transfer and rollback on a shared database.

Allow a host to restrict admission and discovery to locally configured targets. Include an open-source standalone Bun host with scoped management reads, Chat and Responses inference, webhook maintenance and an operator verification suite.
