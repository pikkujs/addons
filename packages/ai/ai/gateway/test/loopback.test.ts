import { test, expect } from 'bun:test'
import { fixture, chat, completion } from './fixture.js'
import { createApplication, inference } from './application.js'
import { provider } from './provider.js'

// Opt in only on machines that permit local TCP sockets.
test.skipIf(process.env.PIKKU_AI_TEST_LOOPBACK !== '1')(
  'Bun listeners forward SSE and propagate socket cancellation',
  async () => {
    const { gateway, key, account } = await fixture(async () =>
      Response.json(completion())
    )
    const hostname = '127.0.0.1'
    let cancel = false,
      closed = false,
      hits = 0
    const upstream = Bun.serve({
      hostname,
      port: 0,
      fetch(req) {
        hits++
        if (!cancel) return provider(req)
        const frame = {
          ...completion(),
          object: 'chat.completion.chunk',
          usage: undefined,
          choices: [
            { index: 0, delta: { content: 'partial' }, finish_reason: null },
          ],
        }
        const mark = () => {
          closed = true
        }
        req.signal.addEventListener('abort', mark, { once: true })
        return new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(
                new TextEncoder().encode(
                  'data: ' + JSON.stringify(frame) + '\n\n'
                )
              )
            },
            cancel: mark,
          }),
          { headers: { 'content-type': 'text/event-stream' } }
        )
      },
    })
    await createApplication(gateway, () => ({
      baseURL: upstream.url.origin + '/v1',
    }))
    const host = Bun.serve({
      hostname,
      port: 0,
      fetch: inference,
    })
    try {
      const request = (signal: AbortSignal) =>
        fetch(host.url.origin + '/v1/chat/completions', {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + key,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ ...chat, stream: true }),
          signal,
        })
      const normal = await request(AbortSignal.timeout(4000))
      expect(await normal.text()).toContain('[DONE]')
      cancel = true
      const stop = new AbortController()
      const partial = await request(
        AbortSignal.any([stop.signal, AbortSignal.timeout(4000)])
      )
      const reader = partial.body!.getReader()
      expect((await reader.read()).done).toBe(false)
      stop.abort()
      await reader.cancel().catch(() => {})
      for (let n = 0; n < 100; n++) {
        if (closed && (await account.accountingHealth()).unresolved === 1) break
        await Bun.sleep(25)
      }
      expect(closed).toBe(true)
      expect(hits).toBe(2)
      expect((await account.accountingHealth()).unresolved).toBe(1)
    } finally {
      await host.stop(true)
      await upstream.stop(true)
    }
  },
  15000
)
