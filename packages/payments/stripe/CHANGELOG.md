# @pikku/addon-stripe

## 0.3.3

### Patch Changes

- 6c007fc: - mysql: optional `allowPublicKeyRetrieval` in `MYSQL_PARAMS` for `caching_sha2_password` servers without TLS (mysql2 3.27).
  - stripe: declares the `STRIPE_API_URL`, `ENVIRONMENT_ID` and `FABRIC_STAGE_ID` variables it already read, which scoped variables now require.
  - ollama: ported to AI SDK 7 (`maxOutputTokens`; usage mapped from `inputTokens`/`outputTokens`). `mode` on generate-object is accepted but ignored, since the SDK dropped it.
- 9ab77c6: Ships German (`de`) translations of the addon's titles, descriptions and secret, variable and credential names in `i18n/de.json`.
- 4f33dc7: Each secret and credential now says what it is in plain words and links to where to get it (for example Stripe's API keys page for the secret key, its webhooks page for the signing secret, and the Google Cloud credentials page for the Google add-ons), so a console can show a 'get it from' link.
- 6c007fc: Build with the latest @pikku/cli and @pikku/core; drop the removed `outDir` config key.

## 0.3.2

### Patch Changes

- e48be11: Rebuild against current pikku. The published build imported core scenario paths that no longer exist, so consumers on current `@pikku/core` failed to type-check. Requires `@pikku/core@^0.12.166`.

## 0.3.1

### Patch Changes

- f406207: Bump @pikku/cli to 0.12.189, @pikku/core to 0.12.142 and @pikku/kysely to 0.13.37.

## 0.3.0

### Minor Changes

- 7c37fe5: Add paymentIntentUpdate, paymentMethodGet and paymentMethodDetach; chargeList filters by paymentIntent; paymentMethodTypes accepted on paymentIntentCreate and setupIntentCreate; payment intent output exposes latestCharge, nextAction and lastPaymentError.

### Patch Changes

- 7c37fe5: Mark `STRIPE_WEBHOOK_SECRET` optional. An app that never wires `stripeWebhookHandler` has no
  webhook to sign, and a required declaration made deploy gates ask for a secret it would never use.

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

## 0.1.9

### Patch Changes

- d80ae67: Tag what the addon creates in Stripe with an `environmentId` (from the
  `ENVIRONMENT_ID` variable, falling back to `FABRIC_STAGE_ID`) on checkout
  sessions, payment intents and subscriptions, and acknowledge-and-ignore webhook
  events tagged with a different `environmentId`. Stripe fans every event out to
  every endpoint on an account, so environments that share an account no longer act
  on each other's events. Events with no `environmentId` are processed as before,
  and with no environment id configured nothing changes.

## 0.1.8

### Patch Changes

- cb62952: Resolve `#pikku/*` in the published package, not in the source tree

  `imports` pointed at `./.pikku/*/index.ts`, which `files: ["dist"]` never ships
  and Node could not load if it did. Every addon published since the addon-leaf
  migration threw `Cannot find module '.../.pikku/addon/function/index.ts'` on
  first import, out of a file the consuming app never wrote. `imports` now names
  the built tree and tsconfig `paths` keeps resolving the source, which is the
  split `pikku new addon` scaffolds.

  The `.pikku` export targets gain the `addon` segment that codegen has written
  since the leaf split; the subpaths consumers write are unchanged.

- a9b146b: Regenerate against @pikku/cli 0.12.111, and raise the @pikku/core floor to the
  version the output was built against

  `WiredSingletonServices` is no longer exported from the generated function leaf.
  The auth and middleware leaves now derive the intersection themselves from
  `RequiredSingletonServices`, because nothing outside a generated leaf ever names
  it — so every addon's `.pikku/addon/**` changes shape and has to be rebuilt
  rather than merely republished.

  The peer floor moves from `^0.12.86` to `^0.12.89` to name the core the output
  was actually generated and typechecked against. Nothing in the new output
  requires it — the leaves reference each other, not core — but a floor that
  records the tested pairing is the point of having one.

## 0.1.7

### Patch Changes

- 2c2a4fd: Move every addon onto the split addon leaf, and off the removed `@pikku/core` root barrel.

  `@pikku/core` 0.12.85 / `@pikku/cli` 0.12.106 split the addon leaf so an
  application cannot shadow a linked addon's own (changeset 7722ceb). The CLI now
  writes per-area barrels — nested under `.pikku/addon/` for an addon, flat under
  `.pikku/` for an app — so the authoring half is reached as `#pikku/addon/setup`
  and a function helper as `#pikku/addon/function`. Every addon here still
  imported a bare `#pikku` mapped onto a single `pikku-types.gen.ts` that is no
  longer written, so codegen failed with PKU724.

  The same release retired the package root of `@pikku/core`: `exports['.']` now
  resolves to a six-name bootstrap shim, and `CoreConfig`, `CoreServices`,
  `CoreSingletonServices` and `CoreUserSession` live on `@pikku/core/types`. Every
  `types/application-types.d.ts` imported them from the root, and because each
  addon sets `skipLibCheck` the dead import was silent: `SingletonServices` simply
  lost its `CoreSingletonServices` base. That is what emptied `allSingletonServices`
  for the addons declaring no services of their own, and what dropped `logger`,
  `secrets` and `variables` off the generated setup types everywhere else.

  Per package:

  - `imports` and tsconfig `paths` map `#pikku/*` onto the barrel index
  - `#pikku` imports move to the barrel that owns each name
  - deep generated specifiers take the `addon/` prefix
  - `forceRequiredServices` names the addon's own singletons, since an addon's
    functions are wired by the consuming app and the inspector's `usedFunctions`
    is empty at addon build time
  - `wireAddon`/`wireRemoteAddon` move off `@pikku/core/rpc` onto `@pikku/core/addon`

  Three addons carried a latent bug that the restored types exposed: `redis` and
  `qdrant` called `.reveal()` on a secret their own schema declares optional, and
  `plentymarkets` reached into the leaf by relative path.

## 0.1.6

### Patch Changes

- 31b0085: Resolve every entry point under `dist`

  `imports["#pikku"]` named `./.pikku/pikku-types.gen.ts` — a TypeScript file, at
  runtime, inside `node_modules` — and `files` published a second copy of
  `.pikku` at the package root whose generated output imported a `../src/` and
  `../types/` the tarball did not contain. The `pikku-bootstrap.gen.js` consumers
  import through the `./.pikku/*` subpath only ever existed under `dist`.
  Everything resolved through the workspace link and none of it resolved on
  install.

  Every entry point now points at the built copy, and `files` is just
  `["dist"]`. The addon's own build resolves `#pikku` through tsconfig
  `paths`, so nothing has to reach into the source tree. Consumer import
  specifiers are unchanged.

- f74a5d6: Ship `types/application-types.d.ts` in the published package.

  The build copied `.pikku` into `dist` but left `types` behind, and TypeScript
  never emits a hand-written `.d.ts` to outDir — so `dist/types` did not exist.
  Every generated file under `dist/.pikku` imports `SingletonServices`, `Services`,
  `Config` and `UserSession` from `../../types/application-types.d.js`, which left
  consumers typechecking against a module that was not there: 14 errors inside
  `node_modules` for an app that merely depends on the addon.

- fd4e79a: Reveal the Stripe secrets instead of handing `SecretValue` to the SDK

  `@pikku/core` changed `SecretService.getSecret` from `Promise<T>` to
  `Promise<SecretValue<T>>` in 0.12.77, but the peer range stayed `^0.12.74` — so
  the addon installs happily against both contracts and only one of them works.
  Against 0.12.77+ the constructor still succeeds, because `new Stripe(key)` only
  stores the value; the throw lands on the first API call, where the SDK builds
  `'Bearer ' + key` and `SecretValue[Symbol.toPrimitive]` raises
  `SecretCoercionError`. Every Stripe call failed, and the stack pointed at the
  SDK rather than at the key.

  `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are now revealed at the service
  factory, and the peer/dev range starts at the release that introduced
  `SecretValue`.

## 0.1.5

### Patch Changes

- 84fa090: Update to `@pikku/core` 0.12.74 and `@pikku/cli` 0.12.96, and migrate the
  breaking changes that came with them: `wireSecret`/`wireVariable`/`wireCredential`
  are now `defineSecret`/`defineVariable`/`defineCredential`, `OAuth2Client` is gone
  from `@pikku/core/oauth2` (OAuth tokens are owned by the platform credential
  service and resolved per request), `AIEmbeddingService` exposes
  `embedQuery`/`embedDocuments` instead of `embed`/`embedMany`, `LocalContent`
  takes a `JWTService`, and `SecretService` is confined to service factories.

## 0.1.4

### Patch Changes

- 4ea93d7: Expand `@pikku/addon-stripe` to cover a full payment-taking app, not just
  server-to-server operations. Adds:

  - **Refunds:** `refundCreate`, `refundGet`, `refundList`.
  - **Products & Prices:** `productCreate/Get/List/Update`, `priceCreate/Get/List/Update` — build a catalog in code instead of the dashboard.
  - **Payment Intents lifecycle:** `paymentIntentGet`, `paymentIntentConfirm`, `paymentIntentCapture` (auth-then-capture), `paymentIntentCancel`. `paymentIntentCreate` now returns `clientSecret` and accepts an optional (rather than required) `paymentMethod` plus `automaticPaymentMethods`/`setupFutureUsage`, enabling client-side Stripe Elements / Payment Element flows.
  - **Setup Intents:** `setupIntentCreate` (save a card without charging) and `setupIntentGet`.
  - **Subscriptions:** `subscriptionCreate` (with `paymentBehavior: default_incomplete` for client-side first payment) alongside the existing get/update/cancel.
  - **Invoices:** `invoiceCreate/Get/List/Finalize/Send/Void/Pay` and `invoiceItemCreate`.
  - **Connect (marketplaces):** `accountCreate`, `accountGet`, `accountLinkCreate`, `transferCreate`, `payoutCreate`.
  - **Checkout:** `checkoutSessionCreate` gains inline `priceData` (dynamic amounts without a pre-created price), `paymentIntentData` (so one-off top-up metadata reaches the `payment_intent.succeeded` webhook that credits a wallet), `subscriptionData`, `allowPromotionCodes`, and `automaticTax`; setup-mode sessions no longer send line items.

  All additions are 1:1 typed wrappers over the Stripe SDK following the existing
  pattern, verified against `stripe-mock`.

  ## I/O normalization pass

  Every function across the addon (both the functions above and the pre-existing
  ones) has been normalized to a uniform convention: all input/output field names
  are camelCase, and genuine Unix-epoch-seconds timestamp fields are now
  `z.string().datetime()` ISO strings instead of raw numbers, built via real
  runtime conversion (not a type cast) so the schema's claims are actually
  enforced. `metadata` is deliberately excluded from both the casing and the
  recursive key transform — its keys and values pass through byte-for-byte in
  both directions — because a production webhook consumer outside this addon
  reads metadata keys by exact match on the Stripe side, and rewriting them here
  would break that round trip. Money amounts and enum/status vocabulary are
  unchanged (still integer minor units and Stripe's own string values); this is
  a casing + dates pass, not a functional rewrite. Verified against `stripe-mock`
  (43 assertions covering the addon; 4 pre-existing assertions for the legacy
  customer `/sources` endpoints — `customerCardAdd`/`Get`/`Remove` and the
  card-based half of `sourceDelete` — are skipped because stripe-mock does not
  implement those endpoints and returns unrelated fixture data for them
  regardless of caller, independent of this change).

## 0.1.3

### Patch Changes

- caa0266: Fix `#pikku` internal package alias to resolve to compiled JS in `dist/.pikku/` instead of the TypeScript source in `.pikku/`. Previously, the `imports` field pointed to `./.pikku/pikku-types.gen.ts`, causing `ERR_MODULE_NOT_FOUND` at runtime in plain Node.js (without tsx) because the re-exported `.gen.js` files only exist in `dist/.pikku/` after compilation.

## 0.1.2

### Patch Changes

- c9339b7: Fix package publishing to use `publishConfig.directory` so `#pikku` imports resolve correctly when consumed from npm.

## 0.1.1

### Patch Changes

- 092e991: Fix .pikku exports to resolve from dist/.pikku instead of root .pikku, preventing module-not-found errors in consumers
- 7a5d17a: Rename `node` config key to `addon` in pikku.config.json

## 0.1.0

Initial release.
