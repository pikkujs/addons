import { test, expect } from 'bun:test'
import { VercelAgentRunner } from '@pikku/ai-vercel'
import { createOpenAI } from '@ai-sdk/openai'
import { generateText, streamText, Output, jsonSchema, tool } from 'ai'
import { fixture, route } from './fixture.js'
import { provider } from './provider.js'
import { EventSourceParserStream } from 'eventsource-parser/stream'
const models = [
  'gpt-5',
  'deepseek-v4.1-flash',
  'claude-opus-4-8',
  'gemini-flash-latest',
]
const more = [
  'gpt-5.6-sol',
  'gpt-5.6-luna',
  'gemini-pro-latest',
  'gemini-flash-lite-latest',
  'deepseek-v4.1-flash-recall',
  'kimi-k2.6',
  'kimi-k2.7-code',
  'kimi-k3',
  'glm-5.2',
  'glm-5.3-flash',
]
const schema = jsonSchema<{ city: string }>({
  type: 'object',
  properties: { city: { type: 'string' } },
  required: ['city'],
  additionalProperties: false,
})

test('152 client requests through four paths and fourteen aliases', async () => {
  let hits = 0
  const { account, handle, key } = await fixture(async (r) => {
    expect(r.headers.has('x-litellm-spend-logs-metadata')).toBe(false)
    hits++
    return provider(r)
  })
  for (const id of [...models, ...more])
    await account.putRoute({
      route: { ...route, id },
      expectedRevision: 0,
      idempotencyKey: 'add-' + id,
    })
  for (const path of ['chat', 'responses', 'shared', 'metered']) {
    const client = createOpenAI({
      baseURL: 'http://localhost/v1',
      apiKey: key,
      fetch: Object.assign(
        async (url: RequestInfo | URL, init?: RequestInit) => {
          const body = JSON.parse(String(init?.body))
          const shared = path === 'shared'
          const headers = new Headers(init?.headers)
          if (path === 'metered' || shared) {
            headers.set(
              'x-litellm-spend-logs-metadata',
              JSON.stringify(body.metadata ?? { agent_id: 'runner' })
            )
            delete body.metadata
          }
          const forced = { ...body, store: false, stream: true }
          const r = await handle(
            new Request(url, {
              ...init,
              headers,
              body: JSON.stringify(shared ? forced : body),
            })
          )
          if (!r.ok)
            throw Error(
              path + ' ' + JSON.stringify(body) + ' ' + (await r.text())
            )
          if (!shared || body.stream) return r
          // Some clients always request a stream, even for buffered generations.
          const events = r
            .body!.pipeThrough(new TextDecoderStream())
            .pipeThrough(new EventSourceParserStream())
          for await (const e of events) {
            const frame = JSON.parse(e.data)
            if (frame.type === 'response.completed')
              return Response.json(frame.response)
          }
          throw Error('Missing terminal response')
        },
        { preconnect: fetch.preconnect }
      ),
    })
    const getModel = (id: string) =>
      path === 'chat' ? client.chat(id) : client.responses(id)
    for (const id of [...models, ...more]) {
      const opts = {
        model: getModel(id),
        maxRetries: 0,
        prompt: 'Return the city Paris',
      }
      const result = await generateText(opts)
      expect(result.text).toBe('hello')
      expect(result.usage.totalTokens).toBe(112)
      const streamed = streamText({ ...opts, onError: () => {} })
      expect(await streamed.text).toBe('hello')
      expect((await streamed.usage).totalTokens).toBe(112)
      if (!models.includes(id)) continue
      const call = await generateText({
        ...opts,
        tools: { lookup: tool({ inputSchema: schema }) },
      })
      expect(call.toolCalls[0]?.input).toEqual({ city: 'Paris' })
      const structured = await generateText({
        ...opts,
        output: Output.object({ schema }),
      })
      expect(structured.output.city).toBe('Paris')
    }
    const runner = new VercelAgentRunner({
      openai: { languageModel: getModel },
    })
    const params = {
      model: 'openai/gpt-5',
      instructions: 'Answer briefly.',
      messages: [
        {
          id: 'one',
          createdAt: new Date(),
          role: 'user' as const,
          content: 'hello',
        },
      ],
      tools: [],
      maxSteps: 1,
      toolChoice: 'auto' as const,
      providerOptions: {},
      agentId: 'harness-analysis',
    }
    expect((await runner.run(params)).text).toBe('hello')
    const channel = { send: async () => {} } as unknown as Parameters<
      typeof runner.stream
    >[1]
    expect((await runner.stream(params, channel)).text).toBe('hello')
  }
  expect(hits).toBe(152)
  const summary = await account.getUsageSummary({
    from: Date.now() - 86400000,
    until: Date.now() + 1000,
  })
  expect(summary.settled).toBe(152)
  expect(summary.providerCostMicros).toBe(152 * 170)
}, 30000)
