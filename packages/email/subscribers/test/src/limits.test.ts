import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fetch } from '@pikku/core/http'
import { addConfirmed, confirmFor, createApp, later, logger, makeList, tokenIn, workflowDump, type App } from './harness.js'

const DAY = 24 * 60

const subscribe = (app: App, email: string) => app.client().call('subscribers:subscribe', { email })
const confirm = (app: App, token: string) => app.client().call('subscribers:confirmSubscription', { token })
const all = (app: App) => app.kysely.selectFrom('subscribersSubscriber').selectAll().orderBy('email').execute()

/** Signs up and says how many confirmations that caused. */
const mailed = async (app: App, email: string): Promise<number> => {
  const sent = app.mail.sent.length
  assert.deepEqual(await subscribe(app, email), { ok: true })
  return app.mail.sent.length - sent
}

test('signups over HTTP are rate limited, and need the application to have a rate limit service', async () => {
  const app = await createApp()
  const post = (email: string) =>
    fetch(
      new Request('https://api.site.example/rpc/subscribers%3Asubscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: { email } }),
      })
    )
  for (let index = 0; index < 30; index++) {
    const response = await post(`person${index}@example.com`)
    assert.equal(response.status, 200, await response.clone().text())
  }
  const refused = await post('one-more@example.com')
  assert.equal(refused.status, 429)
  assert.ok(Number(refused.headers.get('retry-after')) > 0)
  assert.equal(app.mail.sent.length, 30)

  const bare = await createApp()
  delete (bare.services as { rateLimitService?: unknown }).rateLimitService
  assert.equal((await post('ada@example.com')).status, 500)
  assert.equal(bare.mail.sent.length, 0)
})

test('one mailbox gets three confirmations a day, further apart each time', async () => {
  const app = await createApp()
  const email = 'ada@example.com'
  assert.equal(await mailed(app, email), 1)
  assert.equal(await mailed(app, email), 0)
  await later(app, 4)
  assert.equal(await mailed(app, email), 0)
  await later(app, 2)
  assert.equal(await mailed(app, email), 1, 'five minutes after the first')
  await later(app, 30)
  assert.equal(await mailed(app, email), 0, 'an hour has to follow the second')
  await later(app, 31)
  assert.equal(await mailed(app, email), 1)
  await later(app, 600)
  assert.equal(await mailed(app, email), 0, 'the cap')
  await later(app, DAY)
  assert.equal(await mailed(app, email), 1, 'a new day')
  assert.equal(await mailed(app, email), 0)
})

test('signups at once cause one confirmation', async () => {
  const app = await createApp()
  await Promise.all(Array.from({ length: 6 }, () => subscribe(app, 'ada@example.com')))
  assert.equal(app.mail.sent.length, 1)
})

test('a provider that keeps failing is asked at most three times a day for one mailbox', async () => {
  const app = await createApp()
  let attempts = 0
  app.mail.before = () => {
    attempts++
    throw new Error('refused')
  }
  for (let index = 0; index < 8; index++) await subscribe(app, 'ada@example.com')
  assert.equal(attempts, 3)
})

test('tags and Gmail dots share one allowance, and the subscribers stay separate', async () => {
  const app = await createApp()
  assert.equal(await mailed(app, 'adalovelace@gmail.com'), 1)
  for (const alias of ['ada.lovelace@gmail.com', 'adalovelace+1@gmail.com', 'a.d.alovelace+2@googlemail.com']) {
    assert.equal(await mailed(app, alias), 0, alias)
  }
  assert.equal(await mailed(app, 'ada@example.com'), 1)
  assert.equal(await mailed(app, 'ada+news@example.com'), 0)
  assert.equal(await mailed(app, 'a.da@example.com'), 1, 'dots matter outside Gmail')
  assert.equal(await mailed(app, 'ada@example.org'), 1)

  await later(app, 10)
  assert.equal(await mailed(app, 'ada+news@example.com'), 1)
  assert.equal(app.mail.sent.at(-1)!.to, 'ada+news@example.com', 'mail goes to the address as given')
  assert.deepEqual(
    (await all(app)).map((row) => row.email),
    ['a.da@example.com', 'ada+news@example.com', 'ada@example.com', 'ada@example.org', 'adalovelace@gmail.com']
  )
  const stored = JSON.stringify(await app.kysely.selectFrom('subscribersSignupLimit').selectAll().execute())
  assert.ok(!stored.includes('@'), 'the allowance is keyed by a hash')
})

test('an unsubscribed address is mailed once, then at most weekly, and can still come back', async () => {
  const app = await createApp()
  const id = await addConfirmed(app, 'ada@example.com')
  await app.owner('subscribers:unsubscribeSubscriber', { id })

  assert.equal(await mailed(app, 'ada@example.com'), 1, 'a way back right after unsubscribing')
  for (const wait of [10, 120, DAY + 10, 3 * DAY]) {
    await later(app, wait)
    assert.equal(await mailed(app, 'ada@example.com'), 0, `after ${wait} more minutes`)
  }
  await app.owner('subscribers:unsubscribeSubscriber', { id })
  assert.equal(await mailed(app, 'ada@example.com'), 0, 'unsubscribing again earns no further email')
  assert.equal(await mailed(app, 'ada+again@example.com'), 0, 'nor does a tag')

  await later(app, 3 * DAY)
  assert.equal(await mailed(app, 'ada@example.com'), 1, 'a week after the last one')
  await confirm(app, tokenIn(app.mail.sent.at(-1)!.text))
  assert.equal((await all(app)).find((row) => row.id === id)!.status, 'confirmed')
  await later(app, DAY + 10)
  assert.equal(await mailed(app, 'ada@example.com'), 1, 'confirmed again: the ordinary allowance')
  await later(app, 10)
  assert.equal(await mailed(app, 'ada@example.com'), 1)
})

test('unanswered signups are purged once their link has expired; others stay', async () => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'confirmed@example.com')
  const gone = await addConfirmed(app, 'gone@example.com')
  await app.owner('subscribers:unsubscribeSubscriber', { id: gone })
  await subscribe(app, 'forgotten@example.com')
  const forgotten = (await all(app)).find((row) => row.email === 'forgotten@example.com')!
  await app.kysely.insertInto('subscribersListMember').values({ listId: list, subscriberId: forgotten.id }).execute()

  await later(app, 47 * 60)
  await subscribe(app, 'second@example.com')
  assert.ok((await all(app)).some((row) => row.id === forgotten.id), 'its link still works')

  await later(app, 2 * 60)
  await subscribe(app, 'third@example.com')
  assert.deepEqual(
    (await all(app)).map((row) => row.email),
    ['confirmed@example.com', 'gone@example.com', 'second@example.com', 'third@example.com']
  )
  const requests = await app.kysely.selectFrom('subscribersSignup').select('email').orderBy('email').execute()
  assert.deepEqual(requests.map((row) => row.email), ['second@example.com', 'third@example.com'])
  assert.deepEqual(await app.kysely.selectFrom('subscribersListMember').selectAll().execute(), [])

  await later(app, 3 * DAY)
  assert.deepEqual(await app.anyone('subscribers:purgeExpiredSignups'), { removed: 2 })
  const limits = await app.kysely.selectFrom('subscribersSignupLimit').selectAll().execute()
  assert.equal(limits.length, 1, 'only the unsubscribed mailbox is still remembered')
  assert.ok(limits[0]!.optedOutAt)
})

test('erasing a subscriber leaves no signup, and no workflow run that names them', async () => {
  const app = await createApp()
  await app.client().call('subscribers:subscribe', { email: 'ada@example.com', name: 'Ada Lovelace' })
  const token = tokenIn(app.mail.sent.at(-1)!.text)
  const id = (await all(app))[0]!.id
  await app.owner('subscribers:deleteSubscriber', { id })
  assert.deepEqual(await app.kysely.selectFrom('subscribersSignup').selectAll().execute(), [])
  await assert.rejects(confirm(app, token), /INVALID_LINK/)
  assert.doesNotMatch(workflowDump(app), /ada@example\.com|Ada Lovelace/)
})

test('a provider error is stored and logged without addresses or link tokens', async () => {
  const app = await createApp()
  const logged: string[] = []
  app.services.logger = {
    ...logger,
    error: (message: unknown) => void logged.push(String(message instanceof Error ? message.message : message)),
  } as typeof logger
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'ada@example.com', { listIds: [list] })
  const tokens: string[] = []
  app.mail.before = (input) => {
    tokens.push(tokenIn(input.text))
    throw new Error(`550 <${input.to}> and other.person@elsewhere.example refused: ${input.text}`)
  }

  await subscribe(app, 'new@example.com')
  const { broadcastId } = await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  const rows = await app.kysely.selectFrom('subscribersSend').selectAll().where('broadcastId', '=', broadcastId).execute()
  assert.equal(rows[0]!.status, 'failed')
  assert.match(rows[0]!.detail!, /550 <\[address\]>/)
  assert.ok(logged.length > 0)

  const kept = [rows[0]!.detail!, logged.join('\n'), workflowDump(app)].join('\n')
  for (const secret of ['ada@example.com', 'new@example.com', 'other.person@elsewhere.example', ...tokens]) {
    assert.ok(!kept.includes(secret), secret)
  }
})

test('an owner can lift a bounce suppression but never a complaint', async () => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'bounced@example.com', { listIds: [list] })
  await addConfirmed(app, 'angry@example.com', { listIds: [list] })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'bounced@example.com', reason: 'bounced' })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'angry@example.com', reason: 'bounced' })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'angry@example.com', reason: 'complained' })
  const lift = (email: string) => app.owner('subscribers:liftBounceSuppression', { email })

  await assert.rejects(lift('angry@example.com'), /COMPLAINT_STAYS/)
  await assert.rejects(lift('nobody@example.com'), /NOT_FOUND/)
  assert.deepEqual(await lift('Bounced@Example.com'), { ok: true })
  const suppressed = await app.kysely.selectFrom('subscribersSuppression').selectAll().execute()
  assert.deepEqual(suppressed.map((row) => [row.email, row.reason]), [['angry@example.com', 'complained']])

  await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  assert.deepEqual(app.mail.sent.map((email) => email.to), ['bounced@example.com'])
})
