---
name: subscribers-setup
description: Wire @pikku/addon-subscribers into a Pikku app - create the email templates in the company's theme, set the secret and variables, build the confirm and unsubscribe pages, and grant the owner scope. Use when adding a newsletter, mailing list, signup form or broadcast email to an app.
---

# Setting up @pikku/addon-subscribers

Work through every step. A skipped template or setting shows up as a failing signup or a template that cannot be sent.

## 1. Wire the addon

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({
  name: 'subscribers',
  package: '@pikku/addon-subscribers',
  expose: true,
  ui: true,
})
```

- `name` must be `subscribers`. The screen calls `subscribers:<function>`.
- Without `expose: true` no client can call any function, the signup form included. With it, only the 3 public functions and the 20 owner functions are reachable. The owner ones still require the scope.
- Do not set `auth: true` on the wiring: signup, confirm and unsubscribe have no session.

## 2. Give it the services

The addon needs `kysely` with `CamelCasePlugin`, `emailService`, `workflowService`, `secrets`, `variables`, `rateLimitService` and one service your app provides, `subscribersEmails`.

`subscribe` declares a rate limit, so without `rateLimitService` HTTP calls to it return 500. `InMemoryRateLimitService` from `@pikku/core/services` suits one long-running process. With several instances or serverless, provide a shared store.

```ts
// types/application-types.d.ts
import type { SubscribersEmails } from '@pikku/addon-subscribers/types'

export interface SingletonServices extends CoreSingletonServices<Config> {
  subscribersEmails: SubscribersEmails
}
```

```ts
// services.ts
import { EMAILS, renderEmailTemplate } from '#pikku/email/pikku-emails.gen.js'
import type { SubscribersEmails } from '@pikku/addon-subscribers/types'

const subscribersEmails: SubscribersEmails = {
  templates: EMAILS,
  render: (request) => renderEmailTemplate(request as Parameters<typeof renderEmailTemplate>[0]),
}
```

Return `subscribersEmails` from `createSingletonServices`. Use the generated renderer as it is: the addon compares the hash it returns with the deployed template's hash and stops a broadcast if they differ.

`emailService` must pass `headers` on to the provider, or `List-Unsubscribe` is lost. Each broadcast email carries `X-Subscribers-Send-Id`, stable per recipient and broadcast. If your provider accepts an idempotency key, have your email service pass this value as the key and do not forward it as a header.

With a `queueService`, also run your queue and workflow workers. Without one, signups and broadcasts run inside the request: a large broadcast then lasts as long as the request and stops if the request is cut off. Use a queue in production.

Create the tables with `pikku db generate` and apply the migrations. Check that the migration contains the `subscribers_*` tables. If it does not, the installed addon was built without its table metadata: stop and report it.

## 3. Create the email templates

Templates are ordinary Pikku email templates in the app's `emails/` directory (`pikku emails init` scaffolds it, `emailTemplatesDir` in `pikku.config.json` enables it). Read the app's theme and existing pages first and make the emails match: put colors, fonts and `appName` in `emails/theme.json`, the shared frame in `emails/partials/layout.html` (it receives `{{content}}`), and copy in `emails/locales/<locale>.json`.

Each template is three files: `templates/<name>.html`, `templates/<name>.subject.txt` and `templates/<name>.text.txt`. Run `pikku emails generate` (`pikku all` includes it).

### `subscribers-confirm` (required, exactly this name)

| Sent when | Someone signs up, or an owner adds them. At most 3 a day per mailbox, and at most weekly after an unsubscribe. |
| --- | --- |
| Variables | `{{confirmUrl}}` and what the theme and locale files provide, such as `{{appName}}` |

- The HTML needs `<a href="{{confirmUrl}}">`. The text part should print `{{confirmUrl}}`.
- No other variable. The signer's name is deliberately not available: anyone can sign up any address, and their text must not reach that inbox.
- Say what is being confirmed, that the link works for 48 hours, and that ignoring the email does nothing.

### `broadcast-<anything>` (each newsletter or announcement)

The `broadcast-` prefix is what marks a template as sendable. Every other template is invisible to the addon.

| Sent when | An owner confirms a send in the screen. Never automatically. |
| --- | --- |
| `{{name}}` | The recipient's name, may be empty. Word the greeting so it reads well without one. |
| `{{unsubscribeUrl}}` | The recipient's signed unsubscribe link |
| `{{appName}}` | From `theme.json` |

A template is refused, with the reason shown on the screen, unless in every locale:

- it reads no variable besides those three (theme values and `t.*` strings are fine);
- it has a subject;
- the HTML has `<a href="{{unsubscribeUrl}}">` (usually in the layout), outside comments, and the `.text.txt` contains `{{unsubscribeUrl}}`;
- `{{name}}` is written with two braces and used as text, never `{{{name}}}` and never as a link or source address.

The check cannot tell whether CSS hides a link. Keep the unsubscribe link visible and readable.

Content is part of the template: to send new text, edit or add a `broadcast-` template, commit and deploy it. The same version cannot be sent to the same selection of lists and tags twice. A deploy that changes a template while it is being sent halts that broadcast, so do not edit a template during a send.

## 4. Set the secret and variables

| Name | Kind | Required | Value |
| --- | --- | --- | --- |
| `SUBSCRIBERS_LINK_SECRET` | secret | yes | At least 32 random characters. Generate it and let the user store it. Do not print it or commit it. Changing it breaks the unsubscribe links in emails already sent. |
| `SUBSCRIBERS_CONFIRM_URL` | variable | yes | The confirm page, https |
| `SUBSCRIBERS_UNSUBSCRIBE_URL` | variable | yes | The unsubscribe page, https |
| `SUBSCRIBERS_ONE_CLICK_URL` | variable | recommended | The one-click POST route, https |
| `SUBSCRIBERS_FROM` | variable | no | `news@example.com` or `Name <news@example.com>` |
| `SUBSCRIBERS_TEST_RECIPIENT` | variable | for test sends | The one address a test goes to |

`http` is accepted only for localhost.

## 5. Build the two pages and the one-click route

**Confirm page** (`SUBSCRIBERS_CONFIRM_URL`): read `token` from the query, show a button, and call `subscribers:confirmSubscription` with `{ token }` only when it is pressed. Never call it on page load: mail scanners open links. Success and failure each need a message. A failure means the link expired or was used: offer the signup form again.

**Unsubscribe page** (`SUBSCRIBERS_UNSUBSCRIBE_URL`): the same, calling `subscribers:unsubscribe` with `{ token }` behind a button. No login.

**One-click route** (`SUBSCRIBERS_ONE_CLICK_URL`): mail providers POST to it from the `List-Unsubscribe` header.

```ts
import { ref } from '#pikku/function'
import { wireHTTP } from '#pikku/http'

wireHTTP({ method: 'post', route: '/unsubscribe/one-click', func: ref('subscribers:unsubscribe'), auth: false })
```

Wire only POST. If the app has CSRF protection, exempt this route: the caller is a mail provider and the signed token is the authority. Keep query strings of these three URLs out of access logs and analytics where you can, since they carry tokens.

**Signup form**: call `subscribers:subscribe` with `{ email, name?, locale?, listIds?, source? }`. Only lists marked public can be joined this way. Always show the same "check your inbox" message. Call it through the generic rpc route. **Do not wire your own route or MCP tool with `ref('subscribers:subscribe')` without a `rateLimit` on it**: core then drops the function's limit, from `/rpc/:rpcName` too.

The built-in limit is 30 HTTP calls a minute shared by all visitors, and it replaces the app's global limiter for this function. Tell the user this. One abuser can block other signups, so on a public site add a captcha and a per-IP limit at the proxy. See "Signup limits" in the package README.

## 6. Grant the scope

Give `subscribers:manage` to the people who may manage the list and send, through the app's roles. The scope on the screen only hides it; each function enforces it.

## 7. Bounces and complaints

`recordDeliveryFailure` is not callable by clients. From the provider's webhook handler, and only after verifying the webhook's signature:

```ts
await rpc.invoke('subscribers:recordDeliveryFailure', { email, reason: 'bounced' }) // or 'complained'
```

## 8. Verify before saying it works

1. `pikku all` and the type check pass.
2. Sign up your own test address with the real signup form, get the email, confirm.
3. As the owner, preview each `broadcast-` template: none shows a problem. Send a test and open it.
4. Open the unsubscribe link from a real broadcast to your own address, then check the subscriber shows as unsubscribed.

Do not send to real subscribers to test. The screen works only where it runs against this app with a session holding `subscribers:manage`. See "Where the screen works" in the package README before promising it in Pikku Studio.
