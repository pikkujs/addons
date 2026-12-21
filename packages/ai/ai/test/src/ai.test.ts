import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startHost } from '../runtime.mjs'
import { database } from './fixture.js'

test('a generated application rates the pinned synthetic model through local RPC', async (t) => {
  const { gateway } = await database(t, 'sqlite')
  const host = await startHost(t, gateway)
  assert.deepEqual(await host.rpc().invoke('priceFixture', { outputs: 12 }), {
    micros: 180,
  })
})
