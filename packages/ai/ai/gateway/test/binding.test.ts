import { test, expect } from 'bun:test'
import { createGateway } from '@pikku/addon-ai/database'
import { fixture, route, completion } from './fixture.js'
import { bindings, Config } from '../src/config.js'
test('discovery and admission require the same tenant, payer, target and credential binding', async () => {
  const { db, key } = await fixture(async () => Response.json(completion()))
  const entry = {
    tenantId: 'tenant1',
    route,
    apiKeyEnv: 'PIKKU_TEST_ONLY_KEY',
    baseURL: 'https://fixture.invalid/v1',
  }
  const config = Config.parse({
    installationId: 'test',
    writerId: 'local',
    bindings: [entry],
  })
  const resolve = bindings(config)
  const gateway = createGateway(db, {
    installationId: 'test',
    writerId: 'local',
    routeAvailable: (tenant, route) => !!resolve(tenant, route, 'chat'),
  })
  const account = await gateway.connect(key)
  expect((await account.listModels({})).items).toHaveLength(0)
  await expect(
    account.getModelCapabilities({ model: route.id })
  ).rejects.toMatchObject({ code: 'not_found' })
  await expect(
    account.admitModel(
      {
        model: route.id,
        endpoint: 'chat',
        stream: false,
        tools: false,
        structuredOutput: false,
      },
      {}
    )
  ).rejects.toMatchObject({ code: 'not_found' })
  expect(await db.selectFrom('aiAttempt').selectAll().execute()).toHaveLength(0)
  process.env.PIKKU_TEST_ONLY_KEY = 'fixture'
  try {
    expect((await account.listModels({})).items).toHaveLength(1)
    expect(resolve('tenant2', route, 'chat')).toBeUndefined()
    expect(
      resolve('tenant1', { ...route, payer: 'managed' }, 'chat')
    ).toBeUndefined()
    expect(
      resolve('tenant1', { ...route, credentialRef: 'other' }, 'chat')
    ).toBeUndefined()
    expect(
      resolve('tenant1', { ...route, upstreamModel: 'other' }, 'chat')
    ).toBeUndefined()
  } finally {
    delete process.env.PIKKU_TEST_ONLY_KEY
  }
  for (const baseURL of [
    'http://fixture.invalid',
    'https://user:pass@fixture.invalid',
    'https://example.invalid/?key=x',
  ])
    expect(() =>
      Config.parse({ ...config, bindings: [{ ...entry, baseURL }] })
    ).toThrow()
})
