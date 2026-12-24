import type { Config } from '../src/config.js'
import { pikkuState } from '@pikku/core/state'
import { fixtureCatalog, type ModelRoute } from '@pikku/addon-ai'
import { openStore } from '../src/store.js'
import { createApplication, inference as handle } from './application.js'
import type { Transport } from '../src/inference.js'
import { afterEach } from 'bun:test'

import { route } from './data.js'
export * from './data.js'
const stores: Awaited<ReturnType<typeof openStore>>[] = []
afterEach(async () => {
  for (const s of stores.splice(0)) await s.db.destroy()
})
export async function fixture(
  transport: Transport,
  overrides: Partial<ModelRoute> = {},
  hooks: Config['webhooks'] = []
) {
  // Each test has its own database and must receive a fresh addon instance.
  pikkuState('ai', 'package', 'singletonServices', null)
  pikkuState('@pikku/addon-ai', 'package', 'singletonServices', null)
  const store = await openStore({
    initialize: true,
    hooks,
    filename: ':memory:',
    installationId: 'test',
    writerId: 'local',
  })
  stores.push(store)
  const { gateway } = store
  const { token } = await gateway.bootstrap({
    tenantId: 'tenant1',
    subjectId: 'owner',
  })
  const account = await gateway.connect(token)
  await account.importPrices({
    snapshot: fixtureCatalog,
    idempotencyKey: 'prices',
  })
  await account.activatePrices({
    version: fixtureCatalog.version,
    expectedVersion: null,
    idempotencyKey: 'active',
  })
  await account.putRoute({
    route: { ...route, ...overrides },
    expectedRevision: 0,
    idempotencyKey: 'put',
  })
  const key = (
    await account.createKey({
      subjects: ['client'],
      externalId: 'client',
      idempotencyKey: 'issue',
      allowModels: null,
      scopes: [
        'gateway:models:read',
        'gateway:inference:invoke',
        'gateway:budgets:read',
      ],
    })
  ).secret!
  const services = await createApplication(
    gateway,
    () => ({
      baseURL: 'https://fixture.invalid/v1',
      apiKey: 'provider-only',
      inputLimit: 1000,
    }),
    transport,
    hooks.map((h) => new URL(h.url).host)
  )
  const post = (
    body: unknown,
    path = 'chat/completions',
    headers: Record<string, string> = {},
    signal?: AbortSignal
  ) =>
    handle(
      new Request('http://localhost/v1/' + path, {
        method: 'POST',
        headers: {
          authorization: 'Bearer ' + key,
          'content-type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(body),
        signal,
      })
    )
  return { ...store, services, handle, post, account, key, token }
}
