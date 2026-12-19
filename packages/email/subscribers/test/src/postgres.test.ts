import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { PostgresDialect } from 'kysely'
import pg from 'pg'
import { addConfirmed, confirmFor, createApp, makeList, openDatabase, type App } from './harness.js'

let container: StartedPostgreSqlContainer
let app: App
let list: string

before(async () => {
  container = await new PostgreSqlContainer('postgres:17-alpine').start()
  const pool = new pg.Pool({ connectionString: container.getConnectionUri(), max: 10 })
  app = await createApp({ kysely: await openDatabase(new PostgresDialect({ pool })) })
  list = await makeList(app, 'news')
  for (let index = 0; index < 60; index++) {
    await addConfirmed(app, `p${index}@example.com`, { listIds: [list] })
  }
})

after(async () => {
  await app?.kysely.destroy()
  await container?.stop()
})

test('concurrent confirms on Postgres start one broadcast and send each email once', async () => {
  const confirm = await confirmFor(app, { listIds: [list] })
  const outcomes = await Promise.allSettled(
    Array.from({ length: 6 }, () => app.owner('subscribers:sendBroadcast', confirm))
  )
  assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1)
  for (const outcome of outcomes) {
    if (outcome.status === 'rejected') assert.match(outcome.reason.message, /ALREADY_SENT/)
  }
  assert.equal((await app.kysely.selectFrom('subscribersBroadcast').selectAll().execute()).length, 1)
  assert.equal((await app.kysely.selectFrom('subscribersSend').selectAll().execute()).length, 60)
  assert.equal(app.mail.sent.length, 60)
  assert.equal(new Set(app.mail.sent.map((email) => email.to)).size, 60)
})

test('runs of the same batch at once on Postgres do not send twice', async () => {
  const { broadcasts } = await app.owner('subscribers:listBroadcasts')
  const broadcastId = broadcasts[0].id
  app.mail.sent = []
  await app.kysely.updateTable('subscribersSend').set({ status: 'pending', claimedAt: null }).execute()
  await app.kysely.updateTable('subscribersBroadcast').set({ status: 'queued' }).execute()
  app.mail.before = () => new Promise((resolve) => setTimeout(resolve, 2))
  await Promise.all(
    Array.from({ length: 4 }, () => app.anyone('subscribers:sendBroadcastBatch', { broadcastId, batch: 0 }))
  )
  assert.equal(app.mail.sent.length, 50)
  assert.equal(new Set(app.mail.sent.map((email) => email.to)).size, 50)
})

test('signup, confirm and listing run on Postgres', async () => {
  app.mail.before = () => {}
  app.mail.sent = []
  await Promise.all(Array.from({ length: 5 }, () => app.anyone('subscribers:subscribe', { email: 'new@example.com' })))
  assert.equal(app.mail.sent.length, 1, 'one confirmation for concurrent signups')
  const token = /token=([a-f0-9]{64})/.exec(app.mail.sent[0]!.text!)![1]
  const outcomes = await Promise.allSettled(
    Array.from({ length: 4 }, () => app.anyone('subscribers:confirmSubscription', { token }))
  )
  assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1)
  const listed = await app.owner('subscribers:listSubscribers', { email: 'new@example.com' })
  assert.equal(listed.total, 1)
  assert.equal(listed.subscribers[0].status, 'confirmed')
  const { lists } = await app.owner('subscribers:listLists')
  assert.equal(lists[0].members, 60)
})
