import { afterEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { createPlatformServices } from '../src/platform-services.js'

const context = { requiredServices: [] }
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

/** Answers every request with `answer` and keeps what was sent. */
const recordFetch = (answer: unknown) => {
  const sent: { url: string; init: RequestInit }[] = []
  globalThis.fetch = (async (url: string | URL, init: RequestInit) => {
    sent.push({ url: String(url), init })
    return Response.json(answer)
  }) as typeof fetch
  return sent
}

describe('Unleash platform services', () => {
  test('without its variable the app keeps the flags it has', async () => {
    assert.deepEqual(await createPlatformServices({}, {}, context), {})
  })

  test('refuses half a configuration', async () => {
    await assert.rejects(
      async () => createPlatformServices({ UNLEASH_URL: 'https://u.example.com' }, {}, context),
      /UNLEASH_TOKEN/
    )
  })

  test('reads the flags', async () => {
    const sent = recordFetch({
      version: 2,
      features: [{ name: 'new-home', enabled: true, strategies: [{ name: 'default' }] }],
    })
    const { featureFlags } = await createPlatformServices(
      { UNLEASH_URL: 'https://u.example.com', UNLEASH_TOKEN: 'token' },
      {},
      context
    )
    const snapshot = await featureFlags!.snapshot()
    assert.match(JSON.stringify(snapshot), /new-home/)
    assert.match(sent[0].url, /^https:\/\/u\.example\.com\//)
  })
})
