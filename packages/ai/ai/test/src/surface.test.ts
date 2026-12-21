import { startHost } from '../runtime.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { configure, database, request } from './fixture.js'

test('the generated addon exposes only scoped read tools and rechecks nested invocations', async (t) => {
  const { gateway } = await database(t, 'sqlite')
  const { account: admin, token } = await configure(gateway)
  const host = await startHost(t, gateway)
  const rpc = host.rpc(admin.session)
  const collection = await rpc.invoke('ai:listModels', {})
  assert.equal(collection.items[0]?.id, request.model)
  const created = await rpc.invoke('ai:createKey', {
    externalId: 'reader',
    subjects: ['a'],
    idempotencyKey: 'issue',
    allowModels: [request.model],
    scopes: ['gateway:models:read'],
  })
  assert.ok(created.secret)
  const reader = await gateway.connect(created.secret)
  const view = host.rpc(reader.session)
  assert.deepEqual(
    (await view.invoke('ai:listModels', {})).items,
    collection.items
  )
  const input = { model: request.model }
  await assert.rejects(
    view.invoke('ai:getModelCapabilities', { model: 'unauthorized' })
  )
  await assert.rejects(view.invoke('ai:getPrice', input))
  await assert.rejects(view.invoke('ai:getKey', { id: created.id }))
  await assert.rejects(host.rpc().invoke('ai:listModels', {}))
  await assert.rejects(
    host.rpc({ ...admin.session, scopes: [] }).invoke('ai:listModels', {})
  )
  const estimate = { ...input, inputTokens: 100, outputTokens: 12 }
  const quote = await rpc.invoke('ai:estimateCost', estimate)
  assert.equal(quote.upperBoundMicros, 360)
  assert.equal(
    (await rpc.invoke('quoteFixture', estimate)).upperBoundMicros,
    360
  )
  await assert.rejects(view.invoke('quoteFixture', estimate))
  const tools = Object.keys(host.tools())
    .filter((k) => k.startsWith('ai:'))
    .sort()
  assert.deepEqual(tools, [
    'ai:estimateCost',
    'ai:getBudgetStatus',
    'ai:getModelCapabilities',
    'ai:getUsageSummary',
    'ai:listModels',
  ])
  const tool = (
    name: string,
    secret: string,
    params: Record<string, unknown>
  ) =>
    host.tool(
      { id: 1, jsonrpc: '2.0', params },
      {
        http: host.http(
          new Request('http://localhost/mcp', {
            headers: { authorization: 'Bearer ' + secret },
          })
        ),
      },
      name
    )
  const result = await tool('ai:getModelCapabilities', created.secret, input)
  assert.equal(JSON.parse(result.result[0].text).id, request.model)
  await assert.rejects(tool('ai:estimateCost', created.secret, estimate))
  await assert.rejects(tool('ai:createKey', token, {}))
  await rpc.invoke('ai:revokeKey', {
    id: created.id,
    expectedRevision: 1,
    idempotencyKey: 'stop',
    reason: 'complete',
  })
  await assert.rejects(view.invoke('ai:listModels', {}))
})
