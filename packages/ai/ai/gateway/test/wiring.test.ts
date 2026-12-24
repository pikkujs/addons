import { expect, test } from 'bun:test'
import { httpRouter } from '@pikku/core/http'
import { fixture, chat, completion } from './fixture.js'
import '../.pikku/pikku-bootstrap.gen.js'

test('Pikku discovers every inference and control route', () => {
  for (const [method, path] of [
    ['get', '/v1/models'],
    ['get', '/v1/budget-status'],
    ['get', '/v1/model-capabilities/demo'],
    ['post', '/v1/cost-estimates'],
    ['post', '/v1/chat/completions'],
    ['post', '/v1/responses'],
    ['post', '/rpc/listModels'],
  ] as const) {
    expect(httpRouter.match(method, path)).toBeTruthy()
  }
})

test('inference requires a scoped Pikku session before dispatch', async () => {
  let hits = 0
  const { handle, account, post, key } = await fixture(async () => {
    hits++
    return Response.json(completion())
  })
  const reader = await account.createKey({
    subjects: ['reader'],
    externalId: 'reader',
    idempotencyKey: 'reader',
    scopes: ['gateway:models:read'],
    allowModels: null,
  })
  const denied = await post(chat, undefined, {
    authorization: 'Bearer ' + reader.secret,
  })
  expect(denied.status).toBe(403)
  expect(await denied.json()).toMatchObject({ error: { code: 'scope_denied' } })
  const models = await handle(
    new Request('http://localhost/v1/models', {
      headers: { authorization: 'Bearer ' + reader.secret },
    })
  )
  expect(models.status).toBe(200)
  expect(await models.json()).toMatchObject({
    object: 'list',
    data: [{ id: 'demo' }],
  })
  const hidden = await handle(
    new Request('http://localhost/rpc/listModels', {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + key,
        'content-type': 'application/json',
        'x-pikku-remote-contract': '1',
      },
      body: JSON.stringify({ rpcName: 'listModels', data: {} }),
    })
  )
  expect(hidden.status).toBe(404)
  expect(hits).toBe(0)
})

test('addon reads use the active key, scopes and tenant', async () => {
  const { handle, token, key, account } = await fixture(async () => {
    throw new Error('unexpected provider call')
  })
  const read = (path: string, secret = key) =>
    handle(
      new Request('http://localhost/v1/' + path, {
        headers: { authorization: 'Bearer ' + secret },
      })
    )
  const capabilities = await read('model-capabilities/demo')
  expect(capabilities.status).toBe(200)
  expect(await capabilities.json()).toMatchObject({ id: 'demo' })
  expect((await read('budget-status?model=demo')).status).toBe(200)
  expect((await read('budget-status?model=demo', token)).status).toBe(403)
  const estimate = (secret: string) =>
    handle(
      new Request('http://localhost/v1/cost-estimates', {
        method: 'POST',
        headers: {
          authorization: 'Bearer ' + secret,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'demo',
          inputTokens: 10,
          outputTokens: 20,
        }),
      })
    )
  expect((await estimate(key)).status).toBe(403)
  const prices = await account.createKey({
    subjects: ['prices'],
    externalId: 'prices',
    idempotencyKey: 'prices-key',
    scopes: ['gateway:prices:read'],
    allowModels: null,
  })
  expect((await estimate(prices.secret!)).status).toBe(200)
})

test('Pikku returns registered errors and the inference listener only formats the public envelope', async () => {
  const { handle, account, post } = await fixture(async () => {
    throw new Error('unexpected dispatch')
  })
  const unauthenticated = await handle(
    new Request('http://localhost/v1/models')
  )
  expect(unauthenticated.status).toBe(401)
  expect(await unauthenticated.json()).toMatchObject({
    error: { code: 'invalid_key' },
  })
  await account.createBudget({
    rule: { id: 'cap', period: '1d', limitMicros: 1, enforcement: 'reserved' },
    idempotencyKey: 'cap',
  })
  const result = await post(chat)
  expect(result.status).toBe(402)
  expect(result.headers.get('x-request-id')).toBeTruthy()
  expect(await result.json()).toMatchObject({
    error: { type: 'budget_error', code: 'budget_exhausted', param: 'model' },
  })
})
