import { test, expect } from 'bun:test'
import { fixture, completion } from './fixture.js'
import { management } from '../src/admin.js'
test('admin RPC only accepts an independent tenant credential and scoped reads', async () => {
  const { gateway, token, key, account } = await fixture(async () =>
    Response.json(completion())
  )
  const { handle, invoke } = await management(gateway)
  const observer = (await invoke(account.session, 'createKey', {
    externalId: 'audit',
    subjects: ['a'],
    idempotencyKey: 'auditor',
    scopes: ['gateway:models:read'],
    authority: 'tenant',
    allowModels: null,
  })) as { secret: string }
  const read = (key: string, rpcName = 'listModels@v1') =>
    handle(
      new Request('http://localhost/rpc/' + encodeURIComponent(rpcName), {
        method: 'POST',
        headers: {
          authorization: 'Bearer ' + key,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ rpcName, data: {} }),
      })
    )
  expect((await read(key)).status).toBe(403)
  expect((await read(token)).status).toBe(403)
  expect((await read(observer.secret, 'createKey')).status).toBe(403)
  expect((await read(observer.secret, 'getUsageSummary')).status).toBe(403)
  const r = await read(observer.secret)
  expect(r.status).toBe(200)
  expect(await r.text()).toContain('demo')
})
test('a refused webhook remains eligible for retry in the durable outbox', async () => {
  const { db, token, post } = await fixture(async () =>
    Response.json(completion())
  )
  const { deliveries } = await import('../src/hooks.js')
  const { createGateway } = await import('@pikku/addon-ai/database')
  const { chat } = await import('./data.js')
  // Pikku refuses private destinations before making an HTTP request.
  process.env.PIKKU_TEST_SIGNING = 's'.repeat(32)
  try {
    const hooks = await deliveries(db, [
      {
        tenantId: 'tenant1',
        id: 'current',
        reference: 'ledger',
        secretEnv: 'PIKKU_TEST_SIGNING',
        url: 'https://127.0.0.1/usage',
      },
    ])
    const gateway = createGateway(db, {
      installationId: 'test',
      writerId: 'local',
      webhooks: hooks,
    })
    await management(gateway, ['127.0.0.1'])
    const owner = await gateway.connect(token)
    await owner.putWebhook({
      events: ['usage.settled'],
      id: 'finance',
      destinationRef: 'ledger',
      expectedRevision: 0,
      idempotencyKey: 'hook',
    })
    expect((await post(chat)).status).toBe(200)
    expect((await owner.drainPublications({ limit: 1 })).deferred).toBe(1)
    expect((await owner.accountingHealth()).pendingPublications).toBe(1)
    const service =
      hooks.service as import('@pikku/kysely').KyselyWebhookService
    const [attempt] = await service.listDeliveries()
    expect(attempt.status).toBe('failed')
  } finally {
    delete process.env.PIKKU_TEST_SIGNING
  }
})
