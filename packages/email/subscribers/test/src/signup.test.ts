import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addConfirmed, createApp, CONFIRM_URL, later, makeList, sha256, tokenIn, workflowDump, type App } from './harness.js'

const subscriber = (app: App, email: string) =>
  app.kysely.selectFrom('subscribersSubscriber').selectAll().where('email', '=', email).executeTakeFirstOrThrow()

const subscribe = (app: App, data: Record<string, unknown>) => app.client().call('subscribers:subscribe', data)
const confirm = (app: App, token: string) => app.client().call('subscribers:confirmSubscription', { token })

const signups = (app: App) => app.kysely.selectFrom('subscribersSignup').selectAll().orderBy('createdAt').execute()

test('subscribe answers the same for a new, pending, cooling down, confirmed, unsubscribed and suppressed address', async () => {
  const app = await createApp()
  await addConfirmed(app, 'confirmed@example.com')
  const gone = await addConfirmed(app, 'gone@example.com')
  await app.owner('subscribers:unsubscribeSubscriber', { id: gone })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'bounced@example.com', reason: 'bounced' })

  const answers = []
  for (const email of [
    'new@example.com',
    'new@example.com',
    'confirmed@example.com',
    'gone@example.com',
    'bounced@example.com',
  ]) {
    answers.push(await subscribe(app, { email }))
  }
  for (const answer of answers) assert.deepEqual(answer, { ok: true })
  assert.equal(app.mail.to('new@example.com').length, 1, 'one confirmation within the cooldown')
  assert.equal(app.mail.to('bounced@example.com').length, 0)
  assert.equal((await subscriber(app, 'confirmed@example.com')).status, 'confirmed')
  assert.equal((await subscriber(app, 'gone@example.com')).status, 'unsubscribed')
})

test('a provider failure is logged and answered like any other signup', async () => {
  const app = await createApp()
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'bounced@example.com', reason: 'bounced' })
  app.mail.before = () => {
    throw new Error('rejected recipient new@example.com')
  }
  assert.deepEqual(await subscribe(app, { email: 'new@example.com' }), { ok: true })
  assert.deepEqual(await subscribe(app, { email: 'bounced@example.com' }), { ok: true })

  // Nothing went out, so the next signup does not wait for the cooldown.
  app.mail.before = () => {}
  await subscribe(app, { email: 'new@example.com' })
  assert.equal(app.mail.to('new@example.com').length, 1)
})

test('a missing setting fails every signup alike, before any address is looked at', async () => {
  const app = await createApp({ variables: { SUBSCRIBERS_CONFIRM_URL: undefined } })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'bounced@example.com', reason: 'bounced' })
  for (const email of ['new@example.com', 'bounced@example.com']) {
    await assert.rejects(subscribe(app, { email }), /SUBSCRIBERS_CONFIRM_URL is not set/)
  }
  assert.deepEqual(await app.kysely.selectFrom('subscribersSubscriber').selectAll().execute(), [])
})

test('only the hash of a confirmation token is stored, and a workflow run holds no address, name or token', async () => {
  const app = await createApp()
  await subscribe(app, { email: 'Ada@Example.com', name: 'Ada Lovelace' })
  const [email] = app.mail.to('ada@example.com')
  const token = tokenIn(email!.text)
  assert.match(token, /^[a-f0-9]{64}$/)
  assert.ok(email!.html!.includes(`${CONFIRM_URL}?token=${token}`))

  const [signup] = await signups(app)
  assert.equal((await subscriber(app, 'ada@example.com')).status, 'pending')
  assert.equal(signup!.tokenHash, sha256(token))
  assert.ok(!JSON.stringify(signup).includes(token))
  const hours = (Date.parse(signup!.expiresAt) - Date.now()) / 3_600_000
  assert.ok(hours > 47.9 && hours <= 48)

  const stored = workflowDump(app)
  assert.ok(stored.includes(signup!.requestId), 'the dump covers the runs')
  for (const secret of ['ada@example.com', 'Ada@Example.com', 'Ada Lovelace', token]) {
    assert.ok(!stored.includes(secret), secret)
  }
})

test('the confirmation email carries no text the person signing up chose', async () => {
  const app = await createApp()
  await subscribe(app, { email: 'victim@example.com', name: 'Visit evil.example now' })
  assert.ok(!JSON.stringify(app.mail.sent).includes('evil.example'))
})

test('a token confirms once; an expired or unknown one does not', async () => {
  const app = await createApp()
  await subscribe(app, { email: 'ada@example.com' })
  const first = tokenIn(app.mail.sent.at(-1)!.text)
  await assert.rejects(confirm(app, 'f'.repeat(64)), /INVALID_LINK/, 'unknown')

  await app.kysely.updateTable('subscribersSignup').set({ expiresAt: new Date(Date.now() - 1000).toISOString() }).execute()
  await assert.rejects(confirm(app, first), /INVALID_LINK/, 'expired')
  assert.equal((await subscriber(app, 'ada@example.com')).status, 'pending')

  await later(app, 10)
  await subscribe(app, { email: 'ada@example.com', source: 'footer' })
  const second = tokenIn(app.mail.sent.at(-1)!.text)
  assert.deepEqual(await confirm(app, second), { ok: true })
  const row = await subscriber(app, 'ada@example.com')
  assert.equal(row.status, 'confirmed')
  assert.equal(row.consentSource, 'footer')
  assert.ok(row.consentAt)
  assert.deepEqual(await signups(app), [])
  await assert.rejects(confirm(app, second), /INVALID_LINK/, 'used')
})

test("a stranger's later signup leaves the link already sent working, and brings nothing of its own", async () => {
  const app = await createApp()
  const mine = await makeList(app, 'mine', true)
  const theirs = await makeList(app, 'theirs', true)
  await subscribe(app, { email: 'ada@example.com', name: 'Ada', listIds: [mine] })
  const first = tokenIn(app.mail.sent.at(-1)!.text)

  // Once held back by the limit, and once mailed: neither undoes the first link.
  await subscribe(app, { email: 'ada@example.com', name: 'Stranger', listIds: [theirs] })
  await later(app, 10)
  await subscribe(app, { email: 'ada@example.com', name: 'Stranger', listIds: [theirs] })
  assert.equal(app.mail.sent.length, 2)
  const second = tokenIn(app.mail.sent.at(-1)!.text)

  assert.deepEqual(await confirm(app, first), { ok: true })
  assert.equal((await subscriber(app, 'ada@example.com')).name, 'Ada')
  const members = await app.kysely.selectFrom('subscribersListMember').selectAll().execute()
  assert.deepEqual(members.map((member) => member.listId), [mine])
  await assert.rejects(confirm(app, second), /INVALID_LINK/, 'a confirmation ends the other requests')
})

test('the delivery step mails only its own signup, and nothing once that is gone', async () => {
  const app = await createApp()
  const now = new Date().toISOString()
  const request = (requestId: string) => ({
    requestId,
    email: 'ada@example.com',
    name: null,
    locale: null,
    source: 'signup',
    listIds: '[]',
    tokenHash: null,
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    createdAt: now,
  })
  await app.kysely.insertInto('subscribersSignup').values([request('one'), request('two')]).execute()
  const deliver = (requestId: string) => app.anyone('subscribers:deliverSubscriptionConfirmation', { requestId, due: true })

  assert.deepEqual(await deliver('one'), { sent: true })
  const hashes = Object.fromEntries((await signups(app)).map((row) => [row.requestId, row.tokenHash]))
  assert.equal(hashes.one, sha256(tokenIn(app.mail.sent[0]!.text)))
  assert.equal(hashes.two, null)

  await app.kysely.deleteFrom('subscribersSignup').where('requestId', '=', 'two').execute()
  assert.deepEqual(await deliver('two'), { sent: false })
  assert.equal(app.mail.sent.length, 1)
})

test('nothing about an existing subscriber changes until the token comes back, and only public lists are joined', async () => {
  const app = await createApp()
  const open = await makeList(app, 'open', true)
  const closed = await makeList(app, 'closed')
  await addConfirmed(app, 'ada@example.com', { name: 'Ada' })

  await subscribe(app, { email: 'ada@example.com', name: 'Someone Else', listIds: [open, closed] })
  assert.equal((await subscriber(app, 'ada@example.com')).name, 'Ada')
  assert.deepEqual(await app.kysely.selectFrom('subscribersListMember').selectAll().execute(), [])

  await confirm(app, tokenIn(app.mail.sent.at(-1)!.text))
  const members = await app.kysely.selectFrom('subscribersListMember').selectAll().execute()
  assert.deepEqual(members.map((member) => member.listId), [open])
})

test('an address alone never links a subscriber to an app account', async () => {
  const app = await createApp()
  await app
    .client({ userId: 'app-user-1', scopes: [] })
    .call('subscribers:subscribe', { email: 'ada@example.com' })
  assert.equal((await subscriber(app, 'ada@example.com')).appUserId, null)
  await confirm(app, tokenIn(app.mail.sent.at(-1)!.text))
  assert.equal((await subscriber(app, 'ada@example.com')).appUserId, null)

  const { id } = await subscriber(app, 'ada@example.com')
  await app.owner('subscribers:updateSubscriber', { id, appUserId: 'app-user-1' })
  assert.equal((await subscriber(app, 'ada@example.com')).appUserId, 'app-user-1')
})

test('an owner adding someone sends them a confirmation, and cannot confirm for them', async () => {
  const app = await createApp()
  await app.owner('subscribers:addSubscriber', { email: 'ada@example.com', source: 'asked in person' })
  assert.equal((await subscriber(app, 'ada@example.com')).status, 'pending')
  assert.equal(app.mail.to('ada@example.com').length, 1)
})
