import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { createGateway, verifyUsageWebhook } from '@pikku/addon-ai/database'
import { webhookHost } from '../webhook-driver.mjs'
import {
  database,
  configure,
  targets,
  installation,
  terminal,
  request,
} from './fixture.js'

const subscription = {
  id: 'finance',
  events: ['usage.settled'] as const,
  expectedRevision: 0,
  destinationRef: 'approved',
  idempotencyKey: 'subscribe',
}
const old = { id: 'primary', secret: 'A'.repeat(48) }
const next = { id: 'secondary', secret: 'B'.repeat(48) }

async function setup(t: TestContext, dialect: 'postgres' | 'sqlite') {
  let now = Date.now()
  let onResolve: (() => Promise<void>) | undefined
  const { db } = await database(t, dialect)
  const host = await webhookHost(t)
  let destination = { ...old, url: host.url }
  const create = () =>
    createGateway(db, {
      ...installation,
      now: () => now,
      webhooks: {
        service: host.service,
        resolve: async (tenant: string, ref: string) => {
          const invoke = onResolve
          onResolve = undefined
          await invoke?.()
          return tenant === 'a' && ref === 'approved' ? destination : undefined
        },
      },
    })
  const gateway = create()
  const { account, token } = await configure(gateway)
  const { account: other } = await configure(gateway, 'b')
  const peer = await create().connect(token)
  const publish = async () => {
    const attempt = await account.admit(request, {})
    await account.beforeDispatch(attempt, 100)
    await account.commit(attempt, terminal)
  }
  const verify = (body: string, signature: string, keys = [old]) =>
    verifyUsageWebhook(host.service, {
      rawBody: body,
      signature,
      keys,
      now,
      tenantId: 'a',
      installationId: 'test',
      subscriptionId: 'finance',
    })
  return {
    account,
    other,
    peer,
    publish,
    host,
    verify,
    db,
    onNextResolve(fn: () => Promise<void>) {
      onResolve = fn
    },
    rotate() {
      destination = { ...destination, ...next }
    },
    invalid() {
      destination = { ...destination, secret: '' }
    },
    advance(ms: number) {
      now += ms
    },
  }
}
for (const dialect of targets) {
  test(
    dialect +
      ' — a committed event is handed to WebhookService exactly once on a normal competing drain',
    async (t) => {
      const {
        account,
        other,
        peer,
        publish,
        host,
        verify,
        rotate,
        advance,
        db,
      } = await setup(t, dialect)
      await account.putWebhook({
        ...subscription,
        events: [...subscription.events],
      })
      await publish()
      assert.equal(host.jobs.length, 0)
      const results = await Promise.all([
        account.drainPublications({}),
        peer.drainPublications({}),
      ])
      assert.equal(
        results.reduce((n, r) => n + r.queued, 0),
        1
      )
      assert.equal(host.jobs.length, 1)
      const job = host.jobs[0]!
      assert.equal(job.options.backoff, 'exponential')
      assert.equal(job.options.attempts, 4)
      assert.ok(job.data.deliveryId)
      assert.equal(job.data.headers['X-Pikku-Event'], 'usage.settled')
      const signature = job.data.headers['X-Pikku-Signature']!
      const signed = await verify(job.data.body, signature)
      const feed = await account.listUsageEvents({})
      assert.deepEqual(signed, feed.items[0])
      await assert.rejects(verify(job.data.body + ' ', signature))
      await assert.rejects(verify(job.data.body, signature, [next]))
      const list = await account.listDeliveries({})
      const item = list.items[0]!
      assert.equal(item.deliveryId, job.data.deliveryId)
      assert.equal(item.state, 'queued')
      assert.equal(item.deliveryStatus, 'pending')
      assert.equal((await other.listDeliveries({})).items.length, 0)
      assert.equal(item.jobId, 'job-1')
      assert.doesNotMatch(
        JSON.stringify(list),
        /hooks[.]example|127[.]0[.]0[.]1|AAAAAAA/
      )
      assert.doesNotMatch(
        JSON.stringify(
          await db.selectFrom('aiPublication').selectAll().execute()
        ),
        /https?:|AAAAAAA/
      )
      if (process.env.PIKKU_AI_TEST_WEBHOOK === '1') {
        await assert.rejects(host.deliver(0), /503/)
        assert.equal(
          (await account.listDeliveries({})).items[0]?.deliveryStatus,
          'failed'
        )
        await host.deliver(0)
        assert.equal(host.deliveries.length, 2)
        assert.deepEqual(host.deliveries[0], host.deliveries[1])
        assert.equal(host.deliveries[1]!.signature, signature)
        assert.equal((await account.listDeliveries({})).items[0]?.attempts, 2)
        assert.equal(
          (await account.listDeliveries({})).items[0]?.deliveryStatus,
          'delivered'
        )
      }
      const replay = {
        id: item.id,
        expectedRevision: item.revision,
        idempotencyKey: 'again',
        reason: 'Rebuild downstream receipt',
      }
      await assert.rejects(other.replayDelivery(replay), { code: 'not_found' })
      rotate()
      const receipt = await account.replayDelivery(replay)
      assert.deepEqual(await peer.replayDelivery(replay), receipt)
      await peer.drainPublications({})
      assert.equal(host.jobs.length, 2)
      const retry = host.jobs[1]!.data
      assert.notEqual(retry.deliveryId, item.deliveryId)
      assert.deepEqual(
        await verify(retry.body, retry.headers['X-Pikku-Signature']!, [
          old,
          next,
        ]),
        signed
      )
      await assert.rejects(
        verify(retry.body, retry.headers['X-Pikku-Signature']!, [old])
      )
      advance(86400001)
      await assert.rejects(verify(job.data.body, signature))
    }
  )
  test(
    dialect +
      ' — queue outages, lost acknowledgements and disabled destinations retain stable event identity',
    async (t) => {
      const { account, publish, host, peer, verify, advance, invalid } =
        await setup(t, dialect)
      await assert.rejects(async () =>
        account.putWebhook({
          ...subscription,
          events: ['usage.settled'],
          destinationRef: 'https://example.test/usage',
        })
      )
      await account.putWebhook({ ...subscription, events: ['usage.settled'] })
      await publish()
      host.loseNextAck()
      const first = await account.drainPublications({})
      assert.equal(first.deferred, 1)
      assert.equal(host.jobs.length, 1)
      assert.equal((await peer.drainPublications({})).queued, 0)
      advance(60000)
      assert.equal((await peer.drainPublications({})).queued, 1)
      const events = await Promise.all(
        host.jobs.map(({ data }) =>
          verify(data.body, data.headers['X-Pikku-Signature']!)
        )
      )
      assert.equal(events.length, 2)
      assert.deepEqual(events[0], events[1])
      assert.equal((await account.listUsageEvents({})).items.length, 1)
      invalid()
      await publish()
      assert.equal((await peer.drainPublications({})).quarantined, 1)
      assert.equal(
        host.jobs.length,
        2,
        'empty signing keys must not enqueue an unsigned message'
      )
      await publish()
      await account.disableWebhook({
        id: 'finance',
        expectedRevision: 1,
        idempotencyKey: 'stop',
        reason: 'End subscription',
      })
      await publish()
      assert.equal((await peer.drainPublications({})).queued, 0)
      const list = await account.listDeliveries({})
      assert.deepEqual(list.items.map((r) => r.state).sort(), [
        'cancelled',
        'quarantined',
        'queued',
      ])
      assert.equal(host.jobs.length, 2)
    }
  )
}

for (const dialect of targets) {
  test(
    dialect +
      ' — a delayed signing-key lookup cannot cancel an expired or superseded publication',
    async (t) => {
      const { account, peer, publish, host, onNextResolve, advance } =
        await setup(t, dialect)
      await account.putWebhook({ ...subscription, events: ['usage.settled'] })
      await publish()
      onNextResolve(async () => advance(60001))
      const result = await account.drainPublications({ limit: 1 })
      assert.equal(result.cancelled, 0)
      assert.equal(result.deferred, 1)
      assert.equal(host.jobs.length, 0)
      advance(60001)
      assert.equal((await peer.drainPublications({})).queued, 1)
      await publish()
      onNextResolve(async () => {
        advance(60001)
        assert.equal((await peer.drainPublications({})).queued, 1)
      })
      assert.equal((await account.drainPublications({})).superseded, 1)
      assert.equal(host.jobs.length, 2)
      assert.equal(
        (await account.listDeliveries({ state: 'queued' })).items.length,
        2
      )
    }
  )
  test(
    dialect +
      ' — accounting health includes pending and quarantined work and no other tenant',
    async (t) => {
      const { account, other, publish, invalid } = await setup(t, dialect)
      await account.putWebhook({ ...subscription, events: ['usage.settled'] })
      await publish()
      assert.equal((await account.accountingHealth()).pendingPublications, 1)
      assert.equal((await other.accountingHealth()).pendingPublications, 0)
      invalid()
      await account.drainPublications({})
      assert.equal(
        (await account.accountingHealth()).quarantinedPublications,
        1
      )
      const call = await account.admit(request, {})
      await account.beforeDispatch(call, 100)
      await account.commit(call, { outcome: 'unresolved', dispatched: true })
      const health = await account.accountingHealth()
      assert.equal(health.unresolved, 1)
      assert.equal(health.oldestUnresolvedMs, 0)
      assert.equal(health.pendingPublications, 0)
      assert.equal(health.position, 2)
      assert.ok(!JSON.stringify(health).includes(account.session.ai.keyId))
    }
  )
}

for (const dialect of targets) {
  test(
    dialect +
      ' — additive subscription edits keep pending events, removal and re-add never resurrect a handoff',
    async (t) => {
      const { account, publish, host } = await setup(t, dialect)
      await account.putWebhook({ ...subscription, events: ['usage.settled'] })
      await publish()
      await account.putWebhook({
        ...subscription,
        events: ['usage.settled', 'usage.adjusted'],
        idempotencyKey: 'extend',
        expectedRevision: 1,
      })
      assert.equal((await account.drainPublications({})).queued, 1)
      await publish()
      await account.putWebhook({
        ...subscription,
        events: ['usage.adjusted'],
        idempotencyKey: 'narrow',
        expectedRevision: 2,
      })
      await account.putWebhook({
        ...subscription,
        events: ['usage.settled'],
        idempotencyKey: 'restore',
        expectedRevision: 3,
      })
      assert.equal((await account.drainPublications({})).cancelled, 1)
      assert.equal(host.jobs.length, 1)
    }
  )
}

test('delivery status reads run in bounded parallel batches while preserving the original page order', async (t) => {
  const { account, publish, host } = await setup(t, 'sqlite')
  await account.putWebhook({ ...subscription, events: ['usage.settled'] })
  for (let i = 0; i < 10; i++) await publish()
  assert.equal((await account.drainPublications({})).queued, 10)
  let current = 0,
    peak = 0
  const get = host.service.getDelivery.bind(host.service)
  host.service.getDelivery = async (id) => {
    peak = Math.max(peak, ++current)
    try {
      await new Promise<void>((resolve) => setImmediate(resolve))
      return await get(id)
    } finally {
      current--
    }
  }
  const { items } = await account.listDeliveries({})
  const ids = items.map((row) => row.id)
  assert.equal(ids.length, 10)
  assert.deepEqual(ids, [...ids].sort())
  assert.ok(peak > 1 && peak <= 8)
})
