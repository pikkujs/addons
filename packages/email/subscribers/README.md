# @pikku/addon-subscribers

A subscriber list in your app's own database: double opt-in, lists and tags, and sending your app's email templates to them. Emails are designed as Pikku file templates in the app's `emails/` directory, versioned in git and deployed. The addon has no editor.

To set it up, follow [`skills/subscribers-setup/SKILL.md`](./skills/subscribers-setup/SKILL.md): wiring, services, templates, secret and variables, pages and the scope.

## Where the screen works

The addon ships one plugin screen at `/subscribers`: pick a deployed `broadcast-` template, choose lists and tags, preview, send a test, confirm and send, and read the results.

It calls `usePikkuRPC()`, so it works in a host that points that client at the app wiring the addon, with a session holding `subscribers:manage`. The host also provides `@/i18n/messages` and Tailwind.

**It does not work in Pikku Studio against a project today.** Checked against the Studio source:

- Studio mounts screens only for addons that Studio's own functions package wires with `ui: true`. Wiring the addon in your project does not add it.
- A Studio addon screen's `usePikkuRPC()` calls Studio's own backend, not the open project. On the web, only addons Studio lists as workspace addons are forwarded to a workspace.
- Studio's route to a project (`useProjectTarget` in `@pikkustudio/blocks`) is private to Studio. The session `pikku dev` gives Studio holds `admin` and `pikku:otlp:runs`. Neither satisfies `subscribers:manage`, so every owner function would refuse it.
- On a published stage, Studio allows only calls named like reads or starting `admin:`, so test sends, sends and resumes would be refused there.

Closing this needs changes in Studio and Pikku. Until then, call the owner functions from your own app's admin pages.

## Functions

| Public (no session) | |
| --- | --- |
| `subscribe` | Starts a double opt-in |
| `confirmSubscription` | Takes the emailed token: stored hashed, 48 hours, one use. Confirming ends the address's other outstanding signups |
| `unsubscribe` | Takes the signed token of an unsubscribe link. Also the one-click POST target |

| Owner (`subscribers:manage`) | |
| --- | --- |
| Subscribers | `listSubscribers`, `addSubscriber`, `updateSubscriber`, `unsubscribeSubscriber`, `deleteSubscriber`, `liftBounceSuppression` |
| Lists and tags | `listLists`, `saveList`, `deleteList`, `listTags`, `saveTag`, `deleteTag` |
| Broadcasts | `listBroadcastTemplates`, `previewBroadcast`, `sendTestEmail`, `sendBroadcast`, `haltBroadcast`, `resumeBroadcast`, `listBroadcasts`, `getBroadcast` |

Server only, not callable by clients: `recordDeliveryFailure` (call it after verifying your provider's webhook signature), `purgeExpiredSignups`, and the workflow steps `recordSubscriptionSignup`, `deliverSubscriptionConfirmation`, `sendBroadcastBatch`, `finishBroadcast`.

## Tables

`subscribersSubscriber`, `subscribersSignup`, `subscribersSignupLimit`, `subscribersList`, `subscribersTag`, `subscribersListMember`, `subscribersSubscriberTag`, `subscribersBroadcast`, `subscribersSend`, `subscribersSuppression`.

An email address alone never links a subscriber to an app account: only an owner's `updateSubscriber` sets `appUserId`. An owner cannot make someone confirmed: adding them sends the confirmation email, within the same limits as a signup.

`liftBounceSuppression` removes a `bounced` suppression once the owner knows the address works. A `complained` one cannot be lifted.

## Personal data

- `deleteSubscriber` erases the subscriber, memberships, tags and outstanding signups. A suppression stays, with the address. Send records stay and hold no address.
- **Workflow runs hold no address, name or token**: a signup run carries a random request id, a broadcast run a broadcast id and batch numbers. So erasure has nothing to remove from the workflow store. Core can delete runs (`WorkflowRunService.deleteRun`), but the addon does not need it.
- Signups expire after 48 hours. Each later signup removes expired ones and up to 100 pending subscribers older than 48 hours with no live signup. Confirmed and unsubscribed subscribers stay. If signups are rare, schedule `purgeExpiredSignups`. A pending subscriber's lists and tags go with it.
- The signup limits are keyed by an unsalted SHA-256 of the canonical address. It is forgotten after a day, **except for a mailbox that unsubscribed and has not confirmed since**: that marker stays, also after erasure. It can be matched by someone who already knows the address.
- Provider errors are stored on the send record and logged with mail addresses and `token=` values removed. This is pattern matching: other personal data a provider puts in an error stays. Your email service and request logs are outside the addon.

## Sending

A send names the template version and the audience hash of a preview, with `confirm: true`. It is refused if the deployed template changed (in any locale, including its layout, theme or strings) or if the set of recipients changed. One template version goes to one selection of lists and tags once, also under concurrent confirms.

Recipients are the confirmed, unsuppressed members of any chosen list or tag, each once, at most 10,000. They are recorded in the same transaction that checks the audience. A durable workflow then sends them in batches of 50. Right before each send it checks that the broadcast is still sending, that the deployed template is the confirmed version, and that the person is still confirmed and not suppressed.

A broadcast halts, with the reason on the record, when the template changed or disappeared, fails to render or loses its unsubscribe link, or when 5 sends in a row fail. `haltBroadcast` (the screen's **Stop sending**) halts a queued or sending one: no further email starts, and one already with the provider still arrives. `resumeBroadcast` continues with the pending recipients, only while the deployed version is the one the broadcast started with. To send changed content, start a new broadcast: it goes to its whole audience, including people who got the earlier version.

### What can go wrong

- **The crash window.** A recipient is claimed (`pending` to `sending`) before the email goes out, and marked `sent` after the provider accepts it. If the process dies in between, the row stays `sending` and is never sent again. That person got the email once or not at all, and the record cannot tell which. The screen counts these. The addon prefers a missed email to a duplicate.
- **Retrying failures** (`retryFailed`) can deliver twice if the provider accepted an email and still reported an error. `EmailService` has no idempotency key. Each broadcast email carries `X-Subscribers-Send-Id`, stable per recipient and broadcast, which your email service can map to a provider's key.
- **Without a queue service** the workflow runs inside the request. A large broadcast can outlast the request. Resume it, and use a queue in production.

## Signup limits

**The app must provide `rateLimitService`.** `subscribe` declares a core rate limit of 30 calls a minute. Without the service, HTTP calls to it fail with a 500. `InMemoryRateLimitService` counts per process and forgets on restart: with several instances or serverless, use a shared store. A store failure refuses the call (503).

How core applies it:

- Only HTTP and MCP calls are counted, not rpc from server code, queues or workflows.
- It names no `ipHeader`, since that depends on your proxy, so **all visitors share one bucket per route**. It caps signup email, but one abuser can use it up and block other signups.
- It replaces your app's global limiter (`addGlobalRateLimiter`) for this function, including a per-IP one.
- A route's own `rateLimit` overrides it.
- **A route you wire with `ref('subscribers:subscribe')` removes the limit, from that route and from `/rpc/:rpcName` too**: core 0.12.162 registers the `ref` wrapper, which declares no limit, under the same name. If you wire such a route, set `rateLimit` on it, and prefer calling `subscribe` through the generic rpc route only. For a per-visitor limit, a route with `rateLimit: { limit, windowMs, ipHeader }` does it, and then every other way in needs its own limit too.

Per mailbox, the addon sends at most 3 confirmation emails a day: the second no sooner than 5 minutes after the first, the third an hour after the second. A failed send counts, lifts the wait, and is not retried. A mailbox that unsubscribed gets one confirmation on request (the way back), then at most one a week until someone confirms. For counting only, `+tag` is dropped everywhere and dots are dropped for `gmail.com` and `googlemail.com`; subscribers keep their exact addresses. On a domain where `+` addresses are separate mailboxes, they share one allowance.

Someone else can use up a mailbox's allowance. Its owner then holds the emails that were sent, and every link works for 48 hours: a later signup does not replace an earlier one. Use a captcha on a public site.

## Signup privacy

`subscribe` answers `{ ok: true }` for a new, pending, confirmed, unsubscribed, suppressed or limited address. A confirmed address gets a confirmation email like a new one. Nothing about an existing subscriber changes until a token comes back.

- With a queue service, the request does the same work for every address.
- Without one, the email is sent within the request, so **response time can reveal** that an address is suppressed or limited. A failed send is logged and still answered `{ ok: true }`, so a provider error does not reveal it either, and the visitor is not told the email failed.

## Unsubscribe links

The token is the subscriber id and an HMAC over the id and the address, made with `SUBSCRIBERS_LINK_SECRET`. It does not expire. Changing the secret breaks the links in all earlier emails. Links in previews and test emails are unsigned and unsubscribe nobody.

With `SUBSCRIBERS_ONE_CLICK_URL` set, broadcasts carry `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Without it, `List-Unsubscribe` names the unsubscribe page. Check that your email service forwards both headers and that your provider signs them with DKIM.

## Not included

Scheduled sends, open and click tracking, provider webhooks (beyond `recordDeliveryFailure`), imports, free-form HTML and drafting.

## Building and publishing

The package is `private`. The published `@pikku/cli` 0.12.213 writes an empty table description for an addon, so `pikku db generate` in an app would create no tables. A later CLI that publishes addon declarations is needed before release. `prepublishOnly` refuses to publish a build with an empty description.

```sh
bun run build            # in this directory
bun run tsc:screens      # type checks the screen
cd test && bun run test  # needs Docker for the Postgres tests
```
