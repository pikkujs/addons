import { afterEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { createPlatformServices } from '../../src/platform-services.js'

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

const message = {
  to: ['Ann <ann@example.com>', 'bob@example.com'],
  replyTo: 'help@example.com',
  subject: 'Hello',
  html: '<img src="cid:logo">',
  attachments: [
    { filename: 'a.txt', content: Buffer.from('hi'), contentType: 'text/plain' },
    {
      filename: 'logo.png',
      content: 'cG5n',
      contentType: 'image/png',
      contentId: 'logo',
    },
  ],
}

describe('Resend platform services', () => {
  test('without its variable the app keeps the email service it has', async () => {
    assert.deepEqual(
      await createPlatformServices({ EMAIL_FROM: 'a@example.com' }, {}, context),
      {}
    )
  })

  test('sends with attachments, and keeps the other messaging services', async () => {
    const sent = recordFetch({ id: 'm1' })
    const other = { sendMessage: async () => undefined }
    const { messaging } = await createPlatformServices(
      { RESEND_API_KEY: 'key', EMAIL_FROM: 'App <app@example.com>' },
      { messaging: other as never },
      context
    )
    assert.equal((messaging as unknown as typeof other).sendMessage, other.sendMessage)
    await messaging!.email!.send(message)
    const body = JSON.parse(sent[0].init.body as string)
    assert.equal(sent[0].url, 'https://api.resend.com/emails')
    assert.equal(body.from, 'App <app@example.com>')
    assert.deepEqual(body.attachments, [
      { filename: 'a.txt', content: 'aGk=', content_type: 'text/plain' },
      {
        filename: 'logo.png',
        content: 'cG5n',
        content_type: 'image/png',
        content_id: 'logo',
      },
    ])
  })
})
