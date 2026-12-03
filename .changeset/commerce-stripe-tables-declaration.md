---
'@pikku/addon-commerce-stripe': minor
---

Declare the addon's tables with `defineTables` in `db/tables.ts` instead of shipping SQL per dialect in `db/sqlite` and `db/postgres`, which the current Pikku CLI refuses. The consumer's `pikku db generate` now writes the migration for its engine.

The declaration keeps the old SQL's tables, columns, types, nullability, defaults and index names, so an app that already ran the 0.2.x SQL gets no table or column changes. `payment_customer_owner_unique` was an expression index (`COALESCE(stripe_account, '')`), which a declaration cannot state; it is replaced by two partial unique indexes, `payment_customer_owner_default_unique` (no account) and `payment_customer_owner_account_unique` (named account), which enforce the same rule. An existing app gets those two indexes added and keeps its old index.

The addon must be wired as `payment`: the CLI requires every addon table to start with the wired name, and the tables are `payment_*`. An app that wired it under another name (the README used to say `shop`) renames the wiring, which also renames its RPCs and moves the webhook to `/webhooks/payment`.

On SQLite the enum columns (`status`, `capture_method`, `fulfillment_status`, `dispute_status`) no longer get `CHECK` constraints in a new install, as Pikku generates none on SQLite; they are still checked by validation and kept in existing databases. On Postgres they are named `<table>_<column>_<hash>_enum_check` in a new install.

Builds with @pikku/cli 0.12.221 and @pikku/core 0.12.166; @pikku/kysely to 0.13.48.
