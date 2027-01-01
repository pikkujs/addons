# @pikku/addon-google-calendar

## 0.1.3

### Patch Changes

- ecf3bf0: The service that is built for each call is typed as one. It was typed as a singleton, so Pikku took every function to need no such service and never built it: calls failed because it was `undefined`.

## 0.1.2

### Patch Changes

- 9ab77c6: Ships German (`de`) translations of the addon's titles, descriptions and secret, variable and credential names in `i18n/de.json`.
- 4f33dc7: Each secret and credential now says what it is in plain words and links to where to get it (for example Stripe's API keys page for the secret key, its webhooks page for the signing secret, and the Google Cloud credentials page for the Google add-ons), so a console can show a 'get it from' link.
- 6c007fc: Build with the latest @pikku/cli and @pikku/core; drop the removed `outDir` config key.

## 0.1.1

### Patch Changes

- f406207: Bump @pikku/cli to 0.12.189, @pikku/core to 0.12.142 and @pikku/kysely to 0.13.37.

## 0.1.0

### Minor Changes

- ed97575: Each addon with a webhook source now declares it, so an app gets the source by
  wiring the addon: no `wireTriggerWebhookSource` in the app. The source is named
  and routed after the addon's namespace (`/webhooks/<namespace>`), and stays off
  until it is turned on.
- ed97575: Add a webhook source to 53 addons, for `wireTriggerWebhookSource`. Each
  declares how the provider signs deliveries with `verify`, which pikku checks
  against the `<provider>WebhookSecret` singleton credential on every request,
  so a new secret takes effect without a deploy, and its `receive` only parses.
  Each answers the provider's URL handshake where it has one (Zoom, WhatsApp, Strava,
  Microsoft Graph, YouTube, Onfleet, Asana, monday.com, Trello) and returns
  events named after the provider's own event names. Asana also gets
  `asanaWebhookCreate`: its handshake is accepted only with the nonce that call
  holds, and the secret it brings is stored as the credential.

## 0.0.9

### Patch Changes

- 01f6d60: An OAuth2 credential no longer restates its app secret
  
  Every one of these declared a `defineSecret` holding `{ clientId, clientSecret }` for the id its credential already named in `oauth2.appCredentialSecretId`, byte-identical each time — and `gmail`, `google-analytics` and `google-cloud-storage` never declared one at all, so a deployment was never asked for the app credentials their connect flow needs.
  
  `@pikku/core` now derives that secret from the credential, typed as `OAuth2AppCredential`, which is the shape the runtime has always read it as. The declarations are deleted; the secret is still there.
  
  The three Google credentials also drop the `OAuth2` suffix from their display name, so the console's connect list reads `Gmail` rather than `Gmail OAuth2`.
  
  This needs a `@pikku/core` that derives OAuth2 app secrets.

## 0.0.8

### Patch Changes

- 88f2edc: Make the OAuth app secret optional on the 33 addons that declare one.

  Each of these addons declares `defineCredential({ type: 'wire', oauth2: { appCredentialSecretId: '<X>_OAUTH_APP', ... } })` — a wire credential, so a host can hand the token straight to the wire with `setCredential` and never touch the OAuth grant. The app secret gates only that grant. Declaring it required means any deploy using the addon must set a client id and client secret for an authorization flow it does not run: with `@pikku/addon-github` wired and the token supplied on the wire, `pikku fabric deploy apply` still stops on a missing `GITHUB_OAUTH_APP`.

  `optional` says absence is a supported state and `getSecret` resolves `undefined` — it does not weaken the grant path, which still fails on a missing app credential at the point it needs one.

  Two signs this was a scaffold default rather than a decision: `<X>_OAUTH_TOKENS`, the other half of the same `oauth2` block, is already not declared as a required secret; and 21 of the 33 still carry the placeholder `https://example.com/oauth2/authorize` and `.../token` URLs, so the flow the secret gates cannot run at all yet.

  Unchanged: addons whose secret is the only way to authenticate. This touches only the OAuth app secret named by an `appCredentialSecretId`.

## 0.0.7

### Patch Changes

- 092edf8: Move the catalogue metadata from the ignored top-level `node` key to `addon`.

  `node` is not in the CLI config schema, so codegen emitted no
  `console/pikku-addon-meta.gen.json` for these packages and the published tarballs
  shipped none. The registry had nothing to extract and stored every one of them
  with its package name as the display name, an empty description and no
  categories. The metadata was always there — just under a key nothing reads.

## 0.0.6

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

## 0.0.5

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

## 0.0.4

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

## 0.0.3

### Patch Changes

- 84fa090: Update to `@pikku/core` 0.12.74 and `@pikku/cli` 0.12.96, and migrate the
  breaking changes that came with them: `wireSecret`/`wireVariable`/`wireCredential`
  are now `defineSecret`/`defineVariable`/`defineCredential`, `OAuth2Client` is gone
  from `@pikku/core/oauth2` (OAuth tokens are owned by the platform credential
  service and resolved per request), `AIEmbeddingService` exposes
  `embedQuery`/`embedDocuments` instead of `embed`/`embedMany`, `LocalContent`
  takes a `JWTService`, and `SecretService` is confined to service factories.

## 0.0.2

### Patch Changes

- 99d7625: New OpenAPI-generated addons covering 140 integrations across AI, automation,
  cloud, communication, CRM, data, database, devops, documents, ecommerce, email,
  infrastructure, media, monitoring and payments. Each ships typed pikku functions,
  a credential schema and catalogue metadata (display name, categories, icon).
