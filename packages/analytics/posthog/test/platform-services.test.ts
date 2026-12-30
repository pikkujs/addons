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

describe('PostHog platform services', () => {
  test('without its variable the app keeps the flags it has', async () => {
    assert.deepEqual(await createPlatformServices({}, {}, context), {})
  })

  test('refuses half a configuration', async () => {
    await assert.rejects(
      async () =>
        createPlatformServices({ POSTHOG_PERSONAL_API_KEY: 'very-secret' }, {}, context),
      (e: Error) =>
        /POSTHOG_PROJECT_API_KEY/.test(e.message) &&
        !e.message.includes('very-secret')
    )
  })

  test('reads the flags', async () => {
    const sent = recordFetch({
      flags: [{ key: 'new-home', active: true, filters: { groups: [{ properties: [], rollout_percentage: 100 }] } }],
    })
    const { featureFlags } = await createPlatformServices(
      {
        POSTHOG_PERSONAL_API_KEY: 'personal',
        POSTHOG_PROJECT_API_KEY: 'project',
        POSTHOG_HOST: 'https://posthog.example.com',
      },
      {},
      context
    )
    const snapshot = await featureFlags!.snapshot()
    assert.match(JSON.stringify(snapshot), /new-home/)
    assert.match(sent[0].url, /^https:\/\/posthog\.example\.com\/api\//)
  })
})
