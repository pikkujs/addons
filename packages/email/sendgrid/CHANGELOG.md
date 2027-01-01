# @pikku/addon-sendgrid

## 0.3.0

### Minor Changes

- 4052c74: `send` takes a rendered email only: Pikku no longer has email templates, so the `template` field is gone. Needs `@pikku/core` 0.12.181 or later.

## 0.2.2

### Patch Changes

- 9ab77c6: Ships German (`de`) translations of the addon's titles, descriptions and secret, variable and credential names in `i18n/de.json`.
- 4f33dc7: Each secret and credential now says what it is in plain words and links to where to get it (for example Stripe's API keys page for the secret key, its webhooks page for the signing secret, and the Google Cloud credentials page for the Google add-ons), so a console can show a 'get it from' link.
- 6c007fc: Build with the latest @pikku/cli and @pikku/core; drop the removed `outDir` config key.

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
- ed97575: Add a webhook source to 53 addons, for `wireTriggerWebhookSource`. Each
  declares how the provider signs deliveries with `verify`, which pikku checks
  against the `<provider>WebhookSecret` singleton credential on every request,
  so a new secret takes effect without a deploy, and its `receive` only parses.
  Each answers the provider's URL handshake where it has one (Zoom, WhatsApp, Strava,
  Microsoft Graph, YouTube, Onfleet, Asana, monday.com, Trello) and returns
  events named after the provider's own event names. Asana also gets
  `asanaWebhookCreate`: its handshake is accepted only with the nonce that call
  holds, and the secret it brings is stored as the credential.

### Patch Changes

- ed97575: Keep the API base path when resolving a request path. `new URL('/mail/send',
  'https://api.sendgrid.com/v3')` resolves to `https://api.sendgrid.com/mail/send`,
  so every SendGrid and Cloudflare call dropped its `/v3` or `/client/v4`, and a
  Jenkins served under a path lost it.

## 0.1.7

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

## 0.1.6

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

## 0.1.5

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

- 0c11caf: Reveal the vault secret before handing it to the upstream SDK

  `@pikku/core` changed `SecretService.getSecret` from `Promise<T>` to
  `Promise<SecretValue<T>>` in 0.12.77. Every addon still passed the wrapper
  straight into its client, so the secret never reached the wire: a scalar key
  threw `SecretCoercionError` on the first request, where the SDK builds an
  `Authorization` header, and a `*_CREDENTIALS` object silently read every field
  as `undefined` instead. Both failed far from the cause — the stack pointed at
  the vendor SDK, not at the secret.

  Each addon now calls `.reveal()` at the boundary where the value is handed to
  its client, and the peer range starts at the release that introduced
  `SecretValue` so the two contracts can no longer both satisfy it.

## 0.1.4

### Patch Changes

- 84fa090: Update to `@pikku/core` 0.12.74 and `@pikku/cli` 0.12.96, and migrate the
  breaking changes that came with them: `wireSecret`/`wireVariable`/`wireCredential`
  are now `defineSecret`/`defineVariable`/`defineCredential`, `OAuth2Client` is gone
  from `@pikku/core/oauth2` (OAuth tokens are owned by the platform credential
  service and resolved per request), `AIEmbeddingService` exposes
  `embedQuery`/`embedDocuments` instead of `embed`/`embedMany`, `LocalContent`
  takes a `JWTService`, and `SecretService` is confined to service factories.

## 0.1.3

### Patch Changes

- 6470d18: Merge email adapter into API service class — each provider service now implements `EmailService` directly. The separate `*EmailService` adapter classes are removed.

  Constructor accepts `TypedSecretService | string` (for string-keyed providers) or `TypedSecretService | MailgunSecrets` (Mailgun), so host apps can pass credentials directly or let the service resolve them lazily from the secret store.

- caa0266: Fix `#pikku` internal package alias to resolve to compiled JS in `dist/.pikku/` instead of the TypeScript source in `.pikku/`. Previously, the `imports` field pointed to `./.pikku/pikku-types.gen.ts`, causing `ERR_MODULE_NOT_FOUND` at runtime in plain Node.js (without tsx) because the re-exported `.gen.js` files only exist in `dist/.pikku/` after compilation.

## 0.1.2

### Patch Changes

- e742fc6: Add an `EmailService` adapter to each sending email addon — `SmtpEmailService` (email-send), `SendgridEmailService`, `MailgunEmailService`, `MandrillEmailService`, `GmailEmailService`, and `ResendEmailService`. Each implements the core `@pikku/core` `EmailService` interface and is exported so host apps can wire it as `emailService` (the raw API services and RPC functions are unchanged). Also adds the new `@pikku/addon-resend` package.

## 0.1.1

### Patch Changes

- 092e991: Fix .pikku exports to resolve from dist/.pikku instead of root .pikku, preventing module-not-found errors in consumers
- 7a5d17a: Rename `node` config key to `addon` in pikku.config.json

## 0.1.0

Initial release.
