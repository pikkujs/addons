import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startHost } from '../runtime.mjs'
import { database, configure, request, terminal } from './fixture.js'

test('the generated billing and reconciliation RPCs honor object and scope grants and stay out of MCP', async (t) => {
  const { gateway } = await database(t, 'sqlite')
  const { account } = await configure(gateway)
  const host = await startHost(t, gateway)
  const rpc = host.rpc(account.session)
  const token = await account.createKey({
    idempotencyKey: 'billing',
    externalId: 'billing',
    subjects: ['accounting'],
    scopes: ['gateway:usage:export'],
    authority: 'tenant',
    allowModels: null,
  })
  const reader = host.rpc((await gateway.connect(token.secret!)).session)
  await rpc.invoke('ai:putWebhook', {
    id: 'billing',
    destinationRef: 'ledger',
    events: ['usage.unresolved', 'usage.settled'],
    idempotencyKey: 'hook',
    expectedRevision: 0,
  })
  const attempt = await account.admit(request, {})
  await account.beforeDispatch(attempt, 100)
  await account.commit(attempt, { dispatched: true, outcome: 'unresolved' })
  const list = await rpc.invoke('ai:listUnresolvedAttempts', {})
  assert.equal(list.items.length, 1)
  await assert.rejects(reader.invoke('ai:listUnresolvedAttempts', {}))
  const reconcile = {
    action: 'settle',
    id: attempt.id,
    idempotencyKey: 'provider',
    expectedRevision: 1,
    evidence: terminal,
    reason: 'Matched receipt',
    evidenceRef: 'invoice-421',
  }
  await assert.rejects(reader.invoke('ai:reconcileAttempt', reconcile))
  const result = await rpc.invoke('ai:reconcileAttempt', reconcile)
  assert.equal(result.providerCostMicros, 180)
  const events = await reader.invoke('ai:listUsageEvents', {})
  assert.equal(events.items.length, 2)
  assert.deepEqual(
    await reader.invoke('ai:getUsageEvent', { id: events.items[1].id }),
    events.items[1]
  )
  await assert.rejects(reader.invoke('ai:listDeliveries', {}))
  const pending = (await rpc.invoke('ai:listDeliveries', {})).items
  assert.deepEqual(
    pending.map((item: { state: string }) => item.state),
    ['pending', 'pending']
  )
  await rpc.invoke('ai:disableWebhook', {
    id: 'billing',
    expectedRevision: 1,
    reason: 'End test',
    idempotencyKey: 'end',
  })
  assert.equal(
    (await rpc.invoke('ai:listDeliveries', { state: 'pending' })).items.length,
    0
  )
  const names = Object.keys(host.tools())
  assert.equal(names.filter((n) => n.startsWith('ai:')).length, 5)
  for (const name of [
    'listUsageEvents',
    'getUsageEvent',
    'putWebhook',
    'replayDelivery',
    'reconcileAttempt',
  ])
    assert.ok(!names.includes('ai:' + name))
  await assert.rejects(rpc.invoke('ai:drainPublications', {}))
  await assert.rejects(rpc.invoke('ai:sweepExpired', {}))
})
