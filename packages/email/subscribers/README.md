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
| `confirmSubscription` | Takes the emailed token: stored hashed, 48 hours, one use |
| `unsubscribe` | Takes the signed token of an unsubscribe link. Also the one-click POST target |

| Owner (`subscribers:manage`) | |
| --- | --- |
| Subscribers | `listSubscribers`, `addSubscriber`, `updateSubscriber`, `unsubscribeSubscriber`, `deleteSubscriber` |
| Lists and tags | `listLists`, `saveList`, `deleteList`, `listTags`, `saveTag`, `deleteTag` |
| Broadcasts | `listBroadcastTemplates`, `previewBroadcast`, `sendTestEmail`, `sendBroadcast`, `resumeBroadcast`, `listBroadcasts`, `getBroadcast` |

Server only, not callable by clients: `recordDeliveryFailure` (call it after verifying your provider's webhook signature), and the workflow steps `recordSubscriptionSignup`, `deliverSubscriptionConfirmation`, `sendBroadcastBatch`, `finishBroadcast`.

## Tables

`subscribersSubscriber`, `subscribersList`, `subscribersTag`, `subscribersListMember`, `subscribersSubscriberTag`, `subscribersBroadcast`, `subscribersSend`, `subscribersSuppression`.

An email address alone never links a subscriber to an app account: only an owner's `updateSubscriber` sets `appUserId`. An owner cannot make someone confirmed: adding them sends the confirmation email. Deleting a subscriber erases their row and memberships. A suppression of the address stays, and send records stay, which hold no address.

## Sending

A send names the template version and the audience hash of a preview, with `confirm: true`. It is refused if the deployed template changed (in any locale, including its layout, theme or strings) or if the set of recipients changed. One template version goes to one selection of lists and tags once, also under concurrent confirms.

Recipients are the confirmed, unsuppressed members of any chosen list or tag, each once, at most 10,000. They are recorded in the same transaction that checks the audience. A durable workflow then sends them in batches of 50. Right before each send it checks that the broadcast is still sending, that the deployed template is the confirmed version, and that the person is still confirmed and not suppressed.

A broadcast halts, with the reason on the record, when the template changed or disappeared, fails to render or loses its unsubscribe link, or when 5 sends in a row fail. `resumeBroadcast` continues with the pending recipients, only while the deployed version is the one the broadcast started with. To send changed content, start a new broadcast: it goes to its whole audience, including people who got the earlier version.

### What can go wrong

- **The crash window.** A recipient is claimed (`pending` to `sending`) before the email goes out, and marked `sent` after the provider accepts it. If the process dies in between, the row stays `sending` and is never sent again. That person got the email once or not at all, and the record cannot tell which. The screen counts these. The addon prefers a missed email to a duplicate.
- **Retrying failures** (`retryFailed`) can deliver twice if the provider accepted an email and still reported an error. `EmailService` has no idempotency key. Each broadcast email carries `X-Subscribers-Send-Id`, stable per recipient and broadcast, which your email service can map to a provider's key.
- **Without a queue service** the workflow runs inside the request. A large broadcast can outlast the request. Resume it, and use a queue in production.

## Signup privacy

`subscribe` answers `{ ok: true }` for a new, pending, confirmed, unsubscribed or suppressed address. Every address that is not suppressed and was not asked for in the last 5 minutes gets a confirmation email, including confirmed ones. Nothing about an existing subscriber changes until the token comes back.

- With a queue service, the request does no work that depends on the address.
- Without one, the email is sent within the request, so **response time can reveal** that an address is suppressed or in its cooldown. A failed send is logged and still answered `{ ok: true }`, so a provider error does not reveal it either, and the visitor is not told the email failed.
- The workflow store keeps each signup's input, which includes the address and name. Include it in your retention and erasure handling: `deleteSubscriber` does not reach it.
- The addon does not limit how many addresses one visitor submits. Add a rate limit and, on a public site, a captcha.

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
