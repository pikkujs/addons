import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { fetch } from '@pikku/core/http'
import {
  addConfirmed,
  confirmFor,
  createApp,
  LINK_SECRET,
  makeList,
  ONE_CLICK_URL,
  tokenIn,
  UNSUBSCRIBE_URL,
  type App,
} from './harness.js'

const unsubscribe = (app: App, token: string) => app.client().call('subscribers:unsubscribe', { token })

const statuses = async (app: App) =>
  Object.fromEntries(
    (await app.kysely.selectFrom('subscribersSubscriber').select(['email', 'status']).execute()).map((row) => [
      row.email,
      row.status,
    ])
  )

/** Sends a broadcast to two people and returns the tokens their emails carry. */
const sentToTwo = async () => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  const ada = await addConfirmed(app, 'ada@example.com', { listIds: [list] })
  const bob = await addConfirmed(app, 'bob@example.com', { listIds: [list] })
  await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  return {
    app,
    ada,
    bob,
    adaToken: tokenIn(app.mail.to('ada@example.com')[0]!.text),
    bobToken: tokenIn(app.mail.to('bob@example.com')[0]!.text),
  }
}

test('every broadcast email carries its own signed link and the one-click headers', async () => {
  const { app, adaToken, bobToken } = await sentToTwo()
  assert.notEqual(adaToken, bobToken)
  const [email] = app.mail.to('ada@example.com')
  assert.ok(email!.text!.includes(`${UNSUBSCRIBE_URL}&token=${adaToken}`))
  assert.equal(email!.headers!['List-Unsubscribe'], `<${ONE_CLICK_URL}?token=${adaToken}>`)
  assert.equal(email!.headers!['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
  assert.ok(email!.headers!['X-Subscribers-Send-Id'])
})

test('without a one-click address the header names the unsubscribe page and claims no one-click', async () => {
  const app = await createApp({ variables: { SUBSCRIBERS_ONE_CLICK_URL: undefined } })
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'ada@example.com', { listIds: [list] })
  await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  const [email] = app.mail.sent
  assert.ok(email!.headers!['List-Unsubscribe']!.startsWith(`<${UNSUBSCRIBE_URL}&token=`))
  assert.equal(email!.headers!['List-Unsubscribe-Post'], undefined)
})

test('forged, altered and cross-address links are refused alike', async () => {
  const { app, bob, adaToken, bobToken } = await sentToTwo()
  const [adaId, adaSignature] = adaToken.split('.') as [string, string]
  const bobSignature = bobToken.split('.')[1]!
  const sign = (secret: string, payload: string) => createHmac('sha256', secret).update(payload).digest('hex')
  const forged = [
    `${bob}.${adaSignature}`,
    `${adaId}.${bobSignature}`,
    `${adaId}.${adaSignature.slice(0, -1)}${adaSignature.endsWith('0') ? '1' : '0'}`,
    `${adaId}.${adaSignature.slice(0, 32)}`,
    `${adaId}.${sign('another-secret-0123456789abcdefghij', `subscribers.unsubscribe.v1\n${adaId}\nada@example.com`)}`,
    `${adaId}.${sign(LINK_SECRET, `subscribers.unsubscribe.v1\n${adaId}\nbob@example.com`)}`,
    `${adaId}.${sign(LINK_SECRET, adaId)}`,
    `${adaToken}.extra`,
    adaId,
    `${adaId}.`,
    `.${adaSignature}`,
    'preview',
    'test',
  ]
  for (const token of forged) {
    await assert.rejects(unsubscribe(app, token), { name: 'UnprocessableContentError', message: /INVALID_LINK/ }, token)
  }
  assert.deepEqual(await statuses(app), { 'ada@example.com': 'confirmed', 'bob@example.com': 'confirmed' })

  // A link signed for one address stops working if the row's address differs.
  await app.kysely.updateTable('subscribersSubscriber').set({ email: 'moved@example.com' }).where('id', '=', adaId).execute()
  await assert.rejects(unsubscribe(app, adaToken), /INVALID_LINK/)
})

test('a genuine link unsubscribes its own address only, and works twice', async () => {
  const { app, adaToken } = await sentToTwo()
  assert.deepEqual(await unsubscribe(app, adaToken), { ok: true })
  assert.deepEqual(await unsubscribe(app, adaToken), { ok: true })
  assert.deepEqual(await statuses(app), { 'ada@example.com': 'unsubscribed', 'bob@example.com': 'confirmed' })
})

test('unsubscribing cancels an outstanding confirmation link', async () => {
  const { app, adaToken } = await sentToTwo()
  await app.client().call('subscribers:subscribe', { email: 'ada@example.com' })
  const confirmToken = tokenIn(app.mail.sent.at(-1)!.text)
  await unsubscribe(app, adaToken)
  await assert.rejects(app.client().call('subscribers:confirmSubscription', { token: confirmToken }), /INVALID_LINK/)
})

test('a short link secret stops a send before a broadcast exists', async () => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'ada@example.com', { listIds: [list] })
  const confirm = await confirmFor(app, { listIds: [list] })
  await app.services.secrets.setSecret('SUBSCRIBERS_LINK_SECRET', 'short')
  await assert.rejects(app.owner('subscribers:sendBroadcast', confirm), /at least 32 characters/)
  assert.deepEqual(await app.kysely.selectFrom('subscribersBroadcast').selectAll().execute(), [])
  assert.equal(app.mail.sent.length, 0)
})

test('the one-click POST a mail client makes unsubscribes over HTTP; a GET does not', async () => {
  const { app, adaToken } = await sentToTwo()
  const header = app.mail.to('ada@example.com')[0]!.headers!['List-Unsubscribe']!
  const url = header.slice(1, -1)

  const scanned = await fetch(new Request(url, { method: 'GET' }))
  assert.equal(scanned.status, 404)
  assert.equal((await statuses(app))['ada@example.com'], 'confirmed')

  const clicked = await fetch(
    new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'List-Unsubscribe=One-Click',
    })
  )
  assert.equal(clicked.status, 200, await clicked.clone().text())
  assert.equal((await statuses(app))['ada@example.com'], 'unsubscribed')

  const forged = await fetch(
    new Request(`${ONE_CLICK_URL}?token=${adaToken}x`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'List-Unsubscribe=One-Click',
    })
  )
  assert.equal(forged.status, 422)
  // A client tells refusals apart by the code that starts the message it is sent.
  assert.match(((await forged.json()) as { message: string }).message, /^INVALID_LINK: /)
})
