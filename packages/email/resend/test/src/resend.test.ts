import '../.pikku/pikku-bootstrap.gen.js'

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stopSingletonServices } from '@pikku/core/utils'
import { rpcService } from '@pikku/core/rpc'
import {
  ConsoleLogger,
  LocalSecretService,
  LocalVariablesService,
} from '@pikku/core/services'
import { createSingletonServices } from './services.js'

test('resend addon', async () => {
  const variables = new LocalVariablesService(process.env)
  const secrets = new LocalSecretService(variables)
  // Set up secrets for the service
  // await secrets.setSecret('RESEND_CREDENTIALS', { ... })

  const singletonServices = await createSingletonServices({}, {
    logger: new ConsoleLogger(),
    variables,
    secrets,
  })
  const rpc = rpcService.getContextRPCService(singletonServices as any, {})

  try {
    const { passed, failed } = await rpc.invoke('testResend', {})

    console.log(`\n  ${passed} passed`)
    if (failed.length > 0) {
      console.log(`  ${failed.length} failed:`)
      for (const f of failed) console.log(`    \u2717 ${f}`)
    }

    assert.equal(failed.length, 0, `Failed tests:\n${failed.join('\n')}`)
  } finally {
    await stopSingletonServices()
  }
})
