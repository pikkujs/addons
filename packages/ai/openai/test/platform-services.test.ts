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

describe('OpenAI platform services', () => {
  test('without its variable the app keeps the service it has', async () => {
    assert.deepEqual(await createPlatformServices({}, {}, context), {})
  })

  test('refuses a size that is not a number', async () => {
    await assert.rejects(
      async () =>
        createPlatformServices(
          { OPENAI_API_KEY: 'key', OPENAI_EMBEDDING_DIMENSIONS: 'big' },
          {},
          context
        ),
      /OPENAI_EMBEDDING_DIMENSIONS/
    )
  })

  test('embeds with the model and size it is given', async () => {
    const sent = recordFetch({ data: [{ index: 0, embedding: [0.5, 0.25] }] })
    const { aiEmbedding } = await createPlatformServices(
      {
        OPENAI_API_KEY: 'key',
        OPENAI_EMBEDDING_MODEL: 'text-embedding-3-large',
        OPENAI_EMBEDDING_DIMENSIONS: '2',
      },
      {},
      context
    )
    await aiEmbedding!.embedQuery('hello')
    const body = JSON.parse(sent[0].init.body as string)
    assert.equal(body.model, 'text-embedding-3-large')
    assert.equal(body.dimensions, 2)
  })
})
