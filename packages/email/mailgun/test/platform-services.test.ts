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

describe('Mailgun platform services', () => {
  test('without its variable the app keeps the email service it has', async () => {
    assert.deepEqual(
      await createPlatformServices({ EMAIL_FROM: 'a@example.com' }, {}, context),
      {}
    )
  })

  test('sends with attachments, and keeps the other messaging services', async () => {
    const sent = recordFetch({ id: 'm1', message: 'ok' })
    const other = { sendMessage: async () => undefined }
    const { messaging } = await createPlatformServices(
      { MAILGUN_API_KEY: 'key', MAILGUN_DOMAIN: 'mg.example.com', EMAIL_FROM: 'App <app@example.com>' },
      { messaging: other as never },
      context
    )
    assert.equal((messaging as unknown as typeof other).sendMessage, other.sendMessage)
    await messaging!.email!.send(message)
    assert.equal(sent[0].url, 'https://api.mailgun.net/v3/mg.example.com/messages')
    const form = sent[0].init.body as FormData
    assert.equal(form.get('from'), 'App <app@example.com>')
    assert.equal(await (form.get('attachment') as File).text(), 'hi')
  })

  test('refuses half a configuration', async () => {
    const start = async (env: Record<string, string>) =>
      createPlatformServices(env, {}, context)
    await assert.rejects(
      start({ MAILGUN_API_KEY: 'very-secret' }),
      (e: Error) =>
        /MAILGUN_DOMAIN/.test(e.message) && !e.message.includes('very-secret')
    )
    await assert.rejects(
      start({
        MAILGUN_API_KEY: 'key',
        MAILGUN_DOMAIN: 'mg.example.com',
        MAILGUN_API_DOMAIN: 'evil.example.com',
      }),
      /MAILGUN_API_DOMAIN/
    )
  })
})
