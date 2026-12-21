import '../.pikku/pikku-bootstrap.gen.js'

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MySqlContainer } from '@testcontainers/mysql'
import { stopSingletonServices } from '@pikku/core/utils'
import { rpcService } from '@pikku/core/rpc'
import { createSingletonServices } from './services.js'
import { createPlatformServices } from './platform.js'

test('mysql external package', async () => {
  const container = await new MySqlContainer('mysql:8')
    .withDatabase('pikku_test')
    .withUsername('pikku')
    .withRootPassword('root')
    .withUserPassword('pikku')
    .withStartupTimeout(120_000)
    .start()

  try {
    const platformServices = await createPlatformServices(
      {
        MYSQL_PARAMS: JSON.stringify({
          host: container.getHost(),
          port: String(container.getPort()),
          database: container.getDatabase(),
          allowPublicKeyRetrieval: 'true',
        }),
      },
      {},
      { requiredServices: [] }
    )
    await platformServices.secrets!.setSecret('MYSQL_CREDENTIALS', {
      user: container.getUsername(),
      password: container.getUserPassword(),
    })

    const singletonServices = await createSingletonServices({}, platformServices)
    const rpc = rpcService.getContextRPCService(singletonServices as any, {})

    try {
      const { passed, failed } = await rpc.invoke('testMysql', {})

      console.log(`\n  ${passed} passed`)
      if (failed.length > 0) {
        console.log(`  ${failed.length} failed:`)
        for (const f of failed) console.log(`    ✗ ${f}`)
      }

      assert.equal(failed.length, 0, `Failed tests:\n${failed.join('\n')}`)
    } finally {
      await stopSingletonServices()
    }
  } finally {
    await container.stop()
  }
})
