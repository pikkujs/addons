import { startHost } from '../runtime.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { configure, database, request } from './fixture.js'
import type { GatewaySession } from '@pikku/addon-ai/database'

test('getBudgetStatus uses the authenticated subject on every transport', async (t) => {
  const { gateway } = await database(t, 'sqlite')
  const { account, token } = await configure(gateway)
  const { account: other } = await configure(gateway, 'b')
  await account.createBudget({
    idempotencyKey: 'limit',
    rule: {
      id: 'shared',
      period: '1d',
      enforcement: 'settled',
      limitMicros: 800,
    },
  })
  const host = await startHost(t, gateway)
  const input = { model: request.model }
  const read = (session?: GatewaySession) => {
    return host.rpc(session).invoke('ai:getBudgetStatus', input)
  }
  const status = await read(account.session)
  assert.equal(status.limits[0]?.remainingMicros, 800)
  assert.deepEqual((await read(other.session)).limits, [])
  await assert.rejects(read())
  await assert.rejects(read({ ...account.session, scopes: [] }))
  await assert.rejects(read({ ...account.session, userId: 'someone-else' }))
  await assert.rejects(
    read({ ...account.session, ai: { ...account.session.ai, tenantId: 'b' } })
  )
  assert.throws(
    () => gateway.forSession({ ...account.session, userId: 'foreign' }),
    { code: 'unauthorized' }
  )
  await assert.rejects(async () =>
    account.getBudgetStatus({ ...input, ...{ subjectId: 'foreign' } })
  )

  const url = 'http://localhost/v1/budget-status?model=test%2Fsample'
  const headers = { authorization: 'Bearer ' + token }
  const http = await host.fetch(new Request(url, { headers }))
  assert.equal(http.status, 200)
  assert.deepEqual((await http.json()).limits, status.limits)
  assert.equal((await host.fetch(new Request(url))).status, 401)
  const tool = await host.tool(
    { id: 1, jsonrpc: '2.0', params: input },
    {
      http: host.http(new Request(url, { headers })),
    },
    'ai:getBudgetStatus'
  )
  assert.deepEqual(JSON.parse(tool.result[0].text).limits, status.limits)
  await assert.rejects(
    host.tool(
      { id: 2, jsonrpc: '2.0', params: input },
      {},
      'ai:getBudgetStatus'
    )
  )
  const cli = (session?: GatewaySession) =>
    host.cli({
      program: 'pikku-gateway',
      commandPath: ['budget', 'status'],
      data: input,
      session,
      onOutput: () => {},
    })
  assert.deepEqual((await cli(account.session)).limits, status.limits)
  await assert.rejects(cli())
})
