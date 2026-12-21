import '../.pikku/pikku-bootstrap.gen.js'
import {
  fetch as pikkuFetch,
  PikkuFetchHTTPRequest,
  PikkuFetchHTTPResponse,
} from '@pikku/core/http'
import { runMCPTool } from '@pikku/core/mcp'
import { runCLICommand } from '@pikku/core/cli'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stopSingletonServices } from '@pikku/core/utils'
import { rpcService } from '@pikku/core/rpc'
import { createConfig, createSingletonServices } from './services.js'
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
  const services = await createSingletonServices(await createConfig(), {
    aiGateway: gateway,
  })
  t.after(() => stopSingletonServices())
  const input = { model: request.model }
  const read = (session?: GatewaySession) => {
    return rpcService
      .getContextRPCService(services, { session })
      .invoke('ai:getBudgetStatus', input)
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
  const http = await pikkuFetch(new Request(url, { headers }))
  assert.equal(http.status, 200)
  assert.deepEqual((await http.json()).limits, status.limits)
  assert.equal((await pikkuFetch(new Request(url))).status, 401)
  const tool = await runMCPTool(
    { id: 1, jsonrpc: '2.0', params: input },
    {
      http: {
        request: new PikkuFetchHTTPRequest(new Request(url, { headers })),
        response: new PikkuFetchHTTPResponse(),
      },
    },
    'ai:getBudgetStatus'
  )
  assert.deepEqual(JSON.parse(tool.result[0].text).limits, status.limits)
  await assert.rejects(
    runMCPTool(
      { id: 2, jsonrpc: '2.0', params: input },
      {},
      'ai:getBudgetStatus'
    )
  )
  const cli = (session?: GatewaySession) =>
    runCLICommand({
      program: 'pikku-gateway',
      commandPath: ['budget', 'status'],
      data: input,
      singletonServices: services,
      session,
      onOutput: () => {},
    })
  assert.deepEqual((await cli(account.session)).limits, status.limits)
  await assert.rejects(cli())
})
