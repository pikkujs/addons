# @pikku/addon-commerce-stripe

## 0.2.3

### Patch Changes

- ed33788: Marked as an extension, which Pikku now asks of an add-on that ships its own tables.

## 0.2.2

### Patch Changes

- 9ab77c6: Ships German (`de`) translations of the addon's titles, descriptions and secret, variable and credential names in `i18n/de.json`.
- 6c007fc: Declare the addon's tables with `defineTables` in `db/tables.ts` instead of shipping SQL per dialect in `db/sqlite` and `db/postgres`, which the current Pikku CLI refuses. The consumer's `pikku db generate` now writes the migration for its engine.
  
  The declaration keeps the old SQL's tables, columns, types, nullability, defaults and index names, so an app that already ran the 0.2.x SQL gets no table or column changes. `payment_customer_owner_unique` was an expression index (`COALESCE(stripe_account, '')`), which a declaration cannot state; it is replaced by two partial unique indexes, `payment_customer_owner_default_unique` (no account) and `payment_customer_owner_account_unique` (named account), which enforce the same rule. An existing app gets those two indexes added and keeps its old index.
  
  The addon must be wired as `payment`: the CLI requires every addon table to start with the wired name, and the tables are `payment_*`. An app that wired it under another name (the README used to say `shop`) renames the wiring, which also renames its RPCs and moves the webhook to `/webhooks/payment`.
  
  On SQLite the enum columns (`status`, `capture_method`, `fulfillment_status`, `dispute_status`) no longer get `CHECK` constraints in a new install, as Pikku generates none on SQLite; they are still checked by validation and kept in existing databases. On Postgres they are named `<table>_<column>_<hash>_enum_check` in a new install.
  
  Builds with @pikku/cli 0.12.225 and @pikku/core 0.12.171; @pikku/kysely to 0.13.51.
- 4f33dc7: Each secret and credential now says what it is in plain words and links to where to get it (for example Stripe's API keys page for the secret key, its webhooks page for the signing secret, and the Google Cloud credentials page for the Google add-ons), so a console can show a 'get it from' link.

## 0.2.1

### Patch Changes

- f406207: Bump @pikku/cli to 0.12.189, @pikku/core to 0.12.142 and @pikku/kysely to 0.13.37.

## 0.2.0

### Minor Changes

- ed97575: Each addon with a webhook source now declares it, so an app gets the source by
  wiring the addon: no `wireTriggerWebhookSource` in the app. The source is named
  and routed after the addon's namespace (`/webhooks/<namespace>`), and stays off
  until it is turned on.
- ed97575: Webhook source lifecycle steps (`check`, `setup`, `teardown`) for Stripe,
  Shopify, Paddle, Telegram, PagerDuty, SendGrid and Mandrill, so
  `pikku webhooks setup` registers the endpoint and stores the signing secret the
  provider issues in the credential store (`teardown` removes it). Stripe's
  signing secret moves from the `STRIPE_WEBHOOK_SECRET` secret to the
  `stripeWebhookSecret` credential. Stripe gets `stripeWebhookReceive`; commerce-stripe gets
  `receiveStripeWebhook` and `applyStripeWebhookEvent` as the trigger that
  applies events to its tables; PlentyMarkets gets `plentymarketsWebhookReceive`.
  
  Breaking: the HTTP handlers they replace are removed — `stripeWebhookHandler`
  and `STRIPE_WEBHOOK_QUEUE`, `handleStripeWebhook`, and
  `plentymarketsWebhookHandler`, `PLENTYMARKETS_WEBHOOK_QUEUE` and
  `plentymarketsHTTPRoutes`. Wire the webhook source and triggers instead (see
  the READMEs).

## 0.1.2

### Patch Changes

- 6d22988: Optional multi-account support: a payment owner can resolve to a named Stripe
  account (for example by organization country), and customers, carts, orders and
  webhook verification are scoped to that account. The single-account setup is
  unchanged.
  
  Also adds `unarchiveProduct`, a shipping amount override and a caller discount
  on cart checkout, optional `invoice_creation` for one-off purchases,
  `createInstallmentSchedule`, EU bank transfer (`createBankTransferIntent`,
  `getBankTransferInstructions`, `attachPaymentToInvoice`), and `voidInvoice`,
  `cancelPaymentIntent` and `updateInvoice`.
  
  The functions that take a raw Stripe invoice or PaymentIntent id now check that
  it belongs to the caller's Stripe customer, and `createInstallmentSchedule`
  requires an `idempotencyKey` so a retry cannot create a second plan.
- fc2ab59: Rename `@pikku/addon-stripe-commerce` to `@pikku/addon-commerce-stripe`, so the
  capability leads the name and future providers group beside it.
  
  The package was never published, so nothing depends on the old name and this
  costs no migration. The reason to spend the rename now is that a second commerce
  provider is expected: `commerce-*` sorts the ready-made storefronts together in
  a listing, where `*-commerce` scatters them under whichever vendor each wraps.
  
  The distinction the name now carries is the one that matters at install time.
  `@pikku/addon-stripe` is the generated wrapper over Stripe's API — raw
  operations, one call at a time. This package is a working storefront: its own
  tables, catalogue, cart, checkout, orders, fulfilment, refunds and webhook
  settlement, over the Stripe HTTP API with no SDK dependency. An app that wants
  people to buy things wants this one.
  
  `displayName` becomes "Stripe Commerce" and the icon follows the package name,
  so the catalogue entry reads as commerce rather than as a second payments
  integration.
- d80ae67: Tag what the addon creates in Stripe with an `environmentId` (from the
  `ENVIRONMENT_ID` variable, falling back to `FABRIC_STAGE_ID`) on checkout
  sessions, payment intents and subscriptions, and acknowledge-and-ignore webhook
  events tagged with a different `environmentId`. Stripe fans every event out to
  every endpoint on an account, so environments that share an account no longer act
  on each other's events. Events with no `environmentId` are processed as before,
  and with no environment id configured nothing changes.

## 0.1.1

### Patch Changes

- d378ff5: Add `@pikku/addon-commerce-stripe`, a self-contained storefront addon: catalogue,
  cart, checkout, orders, fulfilment and refunds, with the tables it needs shipped
  as addon schema for `pikku db generate`.

  Commerce only, one-off purchases. Subscriptions, plans, seats and licensing are
  deliberately out of scope: better-auth's Stripe plugin already owns access, and
  a second half-implementation of the same thing is worse than none. What the two
  share is the Stripe Customer.

  It talks to Stripe over the raw v1 HTTP API rather than the `stripe` SDK, so it
  adds no runtime dependency — webhook signatures are verified with WebCrypto and
  a constant-time compare, and request bodies are form-encoded in-package.

  The local catalogue is authoritative and mirrored onto Stripe write-through:
  the same call that saves a product pushes it, a price edit creates a
  replacement Price (Stripe's are immutable) and archives the old one, and a
  failed push leaves a null mirror column that checkout fills in on demand. There
  is no reconciler.

  Money is an integer in the currency's minor unit with the currency alongside it,
  never a float and never assumed to be 1/100.

  Fulfilment follows Stripe's guidance rather than the completion event: an order
  whose `payment_status` is still `unpaid` lands in `processing` and moves no
  stock, so a delayed method (SEPA, ACH, bank transfer) cannot ship goods against
  uncleared funds; `async_payment_succeeded` settles it later. Manual capture
  authorises at checkout instead, landing in `authorized` until `captureOrder`
  takes the money — in full, or for less on a part-shipment. Disputes are recorded
  beside payment state rather than rewriting it.

  A buyer is a real Stripe Customer, so a repeat purchase reuses one customer and
  a guest who later signs in keeps theirs. Who that customer belongs to is the
  app's call, not the addon's: `payment_customer` and `payment_cart` record an
  `owner_type`/`owner_id` pair resolved by a `paymentOwner` service, defaulting to
  the session's user — or its org, with `STRIPE_OWNER_TYPE=organization`, which is
  the same choice better-auth models as its `CustomerType`. Both columns are null
  for a guest, and matching falls back to email for one.

  An owner that comes back carrying a `stripeCustomerId` is adopted rather than
  minted, and the default resolver reads exactly that off better-auth's own `user`
  / `organization` row: an app running the better-auth Stripe plugin — which keeps
  a `stripeCustomerId` there and on every `subscription` row — has one Stripe
  customer across both halves instead of two, with nothing to wire and nothing
  imported from better-auth. An app without the plugin probes once and falls back
  to the plain session resolver.

  The webhook receiver acts on eight event types: the four `checkout.session.*`,
  `payment_intent.payment_failed`, `charge.refunded` and the two
  `charge.dispute.*`. Stripe fans every event out to every registered endpoint
  independently, so this receiver and an auth layer's own each get their own copy
  with no coordination between them. Anything outside the eight —
  `customer.subscription.*` above all — is logged, answered 200 and dropped
  without an event row, because that row exists to make a retry a no-op and there
  is nothing to repeat for an event the addon never applied. The 200 is not
  optional: an endpoint that answers anything else is retried and eventually
  disabled by Stripe, which would take the order events with it.

  Reads are scoped to the buyer: with a session, `getOrder` and `listOrders`
  return only what the resolved owner owns, and the explicit `ownerId` filter is
  for a back office wired without one. A guest customer is
  only claimed on an email the owner record carries, never one the caller typed.

  Refunds are recorded in `payment_refund` keyed by Stripe's own refund id, and
  the order total moves by a delta the database applies, so a replayed
  idempotency key or two operators refunding at once cannot double-count or lose
  a refund. A webhook that fails to apply releases its event row so Stripe's
  retry is not swallowed as a duplicate.
