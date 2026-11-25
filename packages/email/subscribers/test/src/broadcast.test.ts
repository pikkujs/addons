import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addConfirmed,
  appEmails,
  confirmFor,
  createApp,
  makeList,
  makeTag,
  redeploy,
  rows,
  type App,
} from './harness.js'

const send = (app: App, confirm: Record<string, unknown>) => app.owner('subscribers:sendBroadcast', confirm)
const broadcast = (app: App, broadcastId: string) => app.owner('subscribers:getBroadcast', { broadcastId })
const recipients = (app: App) => app.mail.sent.map((email) => email.to as string).sort()

/** An app with a list of `count` confirmed people. */
const audience = async (count: number) => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  const people: { id: string; email: string }[] = []
  for (let index = 0; index < count; index++) {
    const email = `p${String(index).padStart(3, '0')}@example.com`
    people.push({ id: await addConfirmed(app, email, { listIds: [list] }), email })
  }
  return { app, list, people }
}

const nothingStarted = async (app: App) => {
  assert.deepEqual(await app.kysely.selectFrom('subscribersBroadcast').selectAll().execute(), [])
  assert.equal(app.mail.sent.length, 0)
}

test('only confirmed, unsuppressed people receive it, each once across several lists and tags', async () => {
  const app = await createApp()
  const first = await makeList(app, 'first')
  const second = await makeList(app, 'second')
  const other = await makeList(app, 'other')
  const tag = await makeTag(app, 'vip')
  await addConfirmed(app, 'everywhere@example.com', { listIds: [first, second], tagIds: [tag] })
  await addConfirmed(app, 'tagged@example.com', { tagIds: [tag] })
  await addConfirmed(app, 'outside@example.com', { listIds: [other] })
  const bounced = await addConfirmed(app, 'bounced@example.com', { listIds: [first] })
  const complained = await addConfirmed(app, 'complained@example.com', { listIds: [first] })
  const gone = await addConfirmed(app, 'gone@example.com', { listIds: [first] })
  const pending = await addConfirmed(app, 'pending@example.com', { listIds: [first] })
  await app.kysely.updateTable('subscribersSubscriber').set({ status: 'pending' }).where('id', '=', pending).execute()
  await app.owner('subscribers:unsubscribeSubscriber', { id: gone })
  assert.ok(bounced && complained)
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'Bounced@example.com', reason: 'bounced' })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'complained@example.com', reason: 'complained' })
  await app.anyone('subscribers:recordDeliveryFailure', { email: 'complained@example.com', reason: 'bounced' })
  const suppression = await app.kysely.selectFrom('subscribersSuppression').selectAll().where('email', '=', 'complained@example.com').executeTakeFirstOrThrow()
  assert.equal(suppression.reason, 'complained')

  const confirm = await confirmFor(app, { listIds: [first, second, first], tagIds: [tag] })
  const result = await send(app, confirm)
  assert.equal(result.recipientCount, 2)
  assert.deepEqual(recipients(app), ['everywhere@example.com', 'tagged@example.com'])
  const state = await broadcast(app, result.broadcastId)
  assert.equal(state.status, 'sent')
  assert.equal(state.templateName, 'broadcast-news')
  assert.equal(state.templateVersion, confirm.templateVersion)
  assert.deepEqual(state.counts, { pending: 0, sending: 0, sent: 2, failed: 0, skipped: 0 })
})

test('a send without an explicit confirm, version and audience is refused', async () => {
  const { app, list } = await audience(1)
  const confirm = await confirmFor(app, { listIds: [list] })
  for (const field of ['confirm', 'templateVersion', 'audienceHash']) {
    const partial: Record<string, unknown> = { ...confirm }
    delete partial[field]
    await assert.rejects(send(app, partial), { name: 'UnprocessableContentError' }, field)
  }
  await assert.rejects(send(app, { ...confirm, confirm: false }), { name: 'UnprocessableContentError' })
  await assert.rejects(send(app, { ...confirm, confirm: 'true' }), { name: 'UnprocessableContentError' })
  await nothingStarted(app)
})

test('a send is refused when the template was deployed again after the preview', async () => {
  const { app, list } = await audience(1)
  const confirm = await confirmFor(app, { listIds: [list] })
  redeploy(app)
  await assert.rejects(send(app, confirm), { name: 'ConflictError', message: /TEMPLATE_CHANGED/ })
  await assert.rejects(
    app.owner('subscribers:sendTestEmail', { templateName: confirm.templateName, templateVersion: confirm.templateVersion }),
    /TEMPLATE_CHANGED/
  )
  await nothingStarted(app)
})

test('a send is refused when the audience changed in any way after the preview', async () => {
  const { app, list, people } = await audience(2)
  const other = await makeList(app, 'other')
  const changes: [string, () => Promise<unknown>][] = [
    ['someone joined', () => addConfirmed(app, 'new@example.com', { listIds: [list] })],
    ['someone left', () => app.owner('subscribers:unsubscribeSubscriber', { id: people[0]!.id })],
    ['someone bounced', () => app.anyone('subscribers:recordDeliveryFailure', { email: people[1]!.email, reason: 'bounced' })],
  ]
  for (const [what, change] of changes) {
    const confirm = await confirmFor(app, { listIds: [list] })
    await change()
    await assert.rejects(send(app, confirm), { name: 'ConflictError', message: /AUDIENCE_CHANGED/ }, what)
  }
  // The same people under another selection are another audience.
  const confirm = await confirmFor(app, { listIds: [list] })
  await assert.rejects(send(app, { ...confirm, listIds: [list, other] }), /AUDIENCE_CHANGED/)
  // As many people, but not the same ones.
  const swap = await confirmFor(app, { listIds: [list] })
  const replaced = await app.kysely.selectFrom('subscribersListMember').select('subscriberId').executeTakeFirstOrThrow()
  await app.kysely.deleteFrom('subscribersListMember').where('subscriberId', '=', replaced.subscriberId).execute()
  await addConfirmed(app, 'swap@example.com', { listIds: [list] })
  await assert.rejects(send(app, swap), /AUDIENCE_CHANGED/)
  await nothingStarted(app)
})

test('empty, unknown and oversized selections are refused', async () => {
  const { app, list } = await audience(0)
  await assert.rejects(confirmFor(app, {}), /choose at least one list or tag/)
  await assert.rejects(confirmFor(app, { listIds: ['11111111-1111-1111-1111-111111111111'] }), /UNKNOWN_AUDIENCE/)
  await assert.rejects(send(app, await confirmFor(app, { listIds: [list] })), /NO_RECIPIENTS/)
  await assert.rejects(
    confirmFor(app, { listIds: Array.from({ length: 51 }, (_, index) => `list-${index}`) }),
    { name: 'UnprocessableContentError' }
  )
  await nothingStarted(app)
})

test('the same version cannot be sent to the same selection twice', async () => {
  const { app, list } = await audience(2)
  const confirm = await confirmFor(app, { listIds: [list] })
  await send(app, confirm)
  await assert.rejects(send(app, confirm), { name: 'ConflictError', message: /ALREADY_SENT/ })
  await addConfirmed(app, 'late@example.com', { listIds: [list] })
  await assert.rejects(send(app, await confirmFor(app, { listIds: [list] })), /ALREADY_SENT/)
  assert.equal(app.mail.sent.length, 2)
})

test('two confirms at once start one broadcast', async () => {
  const { app, list } = await audience(3)
  const confirm = await confirmFor(app, { listIds: [list] })
  const outcomes = await Promise.allSettled([send(app, confirm), send(app, confirm)])
  assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1)
  assert.equal((await app.kysely.selectFrom('subscribersBroadcast').selectAll().execute()).length, 1)
  assert.equal(app.mail.sent.length, 3)
})

test('more recipients than a batch are all sent, each once, and a replayed step sends nothing', async () => {
  const { app, list } = await audience(120)
  const { broadcastId } = await send(app, await confirmFor(app, { listIds: [list] }))
  assert.equal(new Set(recipients(app)).size, 120)
  assert.equal(app.mail.sent.length, 120)
  assert.deepEqual([...new Set((await rows(app, broadcastId)).map((row) => row.batch))].sort(), [0, 1, 2])
  for (const batch of [0, 1, 2]) await app.anyone('subscribers:sendBroadcastBatch', { broadcastId, batch })
  assert.equal(app.mail.sent.length, 120)
})

test('someone who unsubscribes or bounces after the snapshot is not sent to', async () => {
  const { app, list, people } = await audience(4)
  let first = ''
  app.mail.before = async (input) => {
    if (first) return
    first = input.to as string
    const others = people.filter((person) => person.email !== first)
    await app.owner('subscribers:unsubscribeSubscriber', { id: others[0]!.id })
    await app.anyone('subscribers:recordDeliveryFailure', { email: others[1]!.email, reason: 'complained' })
    await app.owner('subscribers:deleteSubscriber', { id: others[2]!.id })
  }
  const { broadcastId, recipientCount } = await send(app, await confirmFor(app, { listIds: [list] }))
  assert.equal(recipientCount, 4)
  assert.deepEqual(recipients(app), [first])
  const state = await broadcast(app, broadcastId)
  assert.deepEqual(state.counts, { pending: 0, sending: 0, sent: 1, failed: 0, skipped: 3 })
  assert.deepEqual(state.problems.map((problem: { detail: string }) => problem.detail).sort(), ['complained', 'deleted', 'unsubscribed'])
})

test('a restart in the middle of a send does not send again to anyone recorded or claimed', async () => {
  const { app, list } = await audience(5)
  let calls = 0
  let died!: () => void
  const death = new Promise<void>((resolve) => (died = resolve))
  const accepted: string[] = []
  app.mail.before = async (input) => {
    if (++calls < 3) return
    // The provider accepts the third email and the process dies before recording it.
    accepted.push(input.to as string)
    died()
    await new Promise(() => {})
  }
  void send(app, await confirmFor(app, { listIds: [list] }))
  await death
  const [{ id: broadcastId }] = (await app.owner('subscribers:listBroadcasts')).broadcasts
  const before = [...recipients(app), ...accepted]
  assert.deepEqual((await broadcast(app, broadcastId)).counts, { pending: 2, sending: 1, sent: 2, failed: 0, skipped: 0 })

  const restarted = await createApp({ kysely: app.kysely })
  await restarted.owner('subscribers:resumeBroadcast', { broadcastId, retryFailed: true })
  assert.equal(restarted.mail.sent.length, 2)
  const everyone = [...before, ...recipients(restarted)]
  assert.equal(new Set(everyone).size, 5)
  assert.equal(everyone.length, 5)
  const state = await broadcast(restarted, broadcastId)
  assert.equal(state.status, 'sent')
  assert.deepEqual(state.counts, { pending: 0, sending: 1, sent: 4, failed: 0, skipped: 0 })
  await assert.rejects(restarted.owner('subscribers:resumeBroadcast', { broadcastId }), /NOTHING_TO_RESUME/)
})

test('an owner stops a send: nothing further goes out, and resume sends the rest once', async () => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  for (const name of ['a', 'b', 'c']) await addConfirmed(app, `${name}@example.com`, { listIds: [list] })
  let stopped = false
  app.mail.before = async () => {
    if (stopped) return
    stopped = true
    const { id } = await app.kysely.selectFrom('subscribersBroadcast').select('id').executeTakeFirstOrThrow()
    await app.owner('subscribers:haltBroadcast', { broadcastId: id })
  }
  const { broadcastId } = await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  assert.equal(app.mail.sent.length, 1, 'only the email already with the provider')
  const halted = await app.owner('subscribers:getBroadcast', { broadcastId })
  assert.equal(halted.status, 'halted')
  assert.equal(halted.haltReason, 'owner')
  assert.deepEqual(halted.counts, { pending: 2, sending: 0, sent: 1, failed: 0, skipped: 0 })
  await assert.rejects(app.owner('subscribers:haltBroadcast', { broadcastId }), /NOTHING_TO_HALT/)
  await assert.rejects(app.owner('subscribers:haltBroadcast', { broadcastId: 'unknown' }), /NOT_FOUND/)

  await app.owner('subscribers:resumeBroadcast', { broadcastId })
  assert.deepEqual(app.mail.sent.map((email) => email.to).sort(), ['a@example.com', 'b@example.com', 'c@example.com'])
  await assert.rejects(app.owner('subscribers:haltBroadcast', { broadcastId }), /NOTHING_TO_HALT/)
})

test('a deploy that changes the template during a send stops it, and the rest get nothing else', async () => {
  const { app, list } = await audience(4)
  app.mail.before = () => {
    if (app.mail.sent.length === 0) redeploy(app)
  }
  const { broadcastId } = await send(app, await confirmFor(app, { listIds: [list] }))
  const state = await broadcast(app, broadcastId)
  assert.equal(state.status, 'halted')
  assert.equal(state.haltReason, 'template-changed')
  assert.deepEqual(state.counts, { pending: 3, sending: 0, sent: 1, failed: 0, skipped: 0 })
  assert.equal(app.mail.sent.length, 1)
  await assert.rejects(app.owner('subscribers:resumeBroadcast', { broadcastId }), /TEMPLATE_CHANGED/)

  // Back on the version it started with, it can finish.
  app.services.subscribersEmails.templates = appEmails.templates
  await app.owner('subscribers:resumeBroadcast', { broadcastId })
  assert.equal(app.mail.sent.length, 4)
  assert.equal(new Set(recipients(app)).size, 4)
  assert.equal((await broadcast(app, broadcastId)).status, 'sent')
})

test('a render that is not the deployed version, and a removed template, halt the send', async () => {
  for (const [reason, change] of [
    [
      'template-changed',
      (app: App) => {
        app.services.subscribersEmails.render = (request) => ({ ...appEmails.render(request), hash: 'another' })
      },
    ],
    [
      'template-missing',
      (app: App) => {
        app.services.subscribersEmails.templates = {}
      },
    ],
  ] as const) {
    const { app, list } = await audience(3)
    app.mail.before = () => {
      if (app.mail.sent.length === 0) change(app)
    }
    const { broadcastId } = await send(app, await confirmFor(app, { listIds: [list] }))
    const state = await broadcast(app, broadcastId)
    assert.equal(state.haltReason, reason)
    assert.equal(app.mail.sent.length, 1)
    assert.deepEqual(state.counts, { pending: 2, sending: 0, sent: 1, failed: 0, skipped: 0 })
  }
})

test('a failing provider stops the broadcast after five in a row, and failures are retried only on request', async () => {
  const { app, list } = await audience(8)
  app.mail.before = () => {
    throw new Error('provider down')
  }
  const { broadcastId } = await send(app, await confirmFor(app, { listIds: [list] }))
  let state = await broadcast(app, broadcastId)
  assert.equal(state.haltReason, 'provider-errors')
  assert.deepEqual(state.counts, { pending: 3, sending: 0, sent: 0, failed: 5, skipped: 0 })

  app.mail.before = () => {}
  await app.owner('subscribers:resumeBroadcast', { broadcastId })
  assert.equal(app.mail.sent.length, 3, 'failed ones stay failed')
  await app.owner('subscribers:resumeBroadcast', { broadcastId, retryFailed: true })
  assert.equal(app.mail.sent.length, 8)
  state = await broadcast(app, broadcastId)
  assert.equal(state.status, 'sent')
  assert.equal(new Set(recipients(app)).size, 8)
})

test('a test email goes to the configured address only, with a link that unsubscribes nobody', async () => {
  const { app, list } = await audience(1)
  const { templateName, templateVersion } = await confirmFor(app, { listIds: [list] })
  const request = { templateName, templateVersion, sampleName: 'Sample' }
  await assert.rejects(app.owner('subscribers:sendTestEmail', { ...request, to: 'stranger@example.com' }), {
    name: 'UnprocessableContentError',
  })
  assert.equal(app.mail.sent.length, 0)
  const answer = await app.owner('subscribers:sendTestEmail', request)
  assert.deepEqual(answer, { to: 'owner@site.example' })
  assert.deepEqual(recipients(app), ['owner@site.example'])
  assert.ok(app.mail.sent[0]!.text!.includes('token=test'))

  const unset = await createApp({ variables: { SUBSCRIBERS_TEST_RECIPIENT: undefined } })
  await assert.rejects(unset.owner('subscribers:sendTestEmail', { templateName, templateVersion }), /TEST_RECIPIENT_NOT_SET/)
  assert.equal(unset.mail.sent.length, 0)
})
