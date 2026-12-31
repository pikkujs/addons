import '../.pikku/pikku-bootstrap.gen.js'

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stopSingletonServices } from '@pikku/core/utils'
import { rpcService } from '@pikku/core/rpc'
import { LocalSecretService } from '@pikku/core/services'
import { createSingletonServices } from './services.js'

test('fsome addon', async () => {
  const secrets = new LocalSecretService()

  const singletonServices = await createSingletonServices({}, { secrets })
  const rpc = rpcService.getContextRPCService(singletonServices as any, {
    getCredential: async () => ({ apiKey: 'test-key' }),
    getCredentials: async () => ({ fsome: { apiKey: 'test-key' } }),
  } as any)

  try {
    const { passed, failed } = await rpc.invoke('testFsome', {})

    console.log(`\n  ${passed} passed`)
    if (failed.length > 0) {
      console.log(`  ${failed.length} failed:`)
      for (const f of failed) console.log(`    \u2717 ${f}`)
    }

    assert.equal(passed + failed.length, 8)
    assert.equal(failed.length, 0, `Failed tests:\n${failed.join('\n')}`)
  } finally {
    await stopSingletonServices()
  }
})
