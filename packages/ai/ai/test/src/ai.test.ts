import '../.pikku/pikku-bootstrap.gen.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stopSingletonServices } from '@pikku/core/utils'
import { rpcService } from '@pikku/core/rpc'
import { createConfig, createSingletonServices } from './services.js'

test('a generated application rates the pinned synthetic model through local RPC', async () => {
  const services = await createSingletonServices(await createConfig(), {})
  const rpc = rpcService.getContextRPCService(services, {})
  try {
    assert.deepEqual(await rpc.invoke('priceFixture', { outputs: 12 }), {
      micros: 180,
    })
  } finally {
    await stopSingletonServices()
  }
})
