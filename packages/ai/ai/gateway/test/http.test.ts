import { test, expect } from 'bun:test'
import { fixture, chat, completion } from './fixture.js'
test('one forwarded call, stripped attribution and stable settled receipt', async () => {
  const calls: Request[] = []
  const { post, account } = await fixture(async (req) => {
    calls.push(req)
    return Response.json(completion())
  })
  const headers = {
    'idempotency-key': 'one',
    'x-litellm-spend-logs-metadata': 'private',
  }
  const r = await post(chat, undefined, headers)
  expect(r.status).toBe(200)
  expect(r.headers.get('x-gateway-cost-micros')).toBe('170')
  expect(((await r.json()) as any).model).toBe('demo')
  const retry = await post(chat, undefined, headers)
  expect(retry.status).toBe(409)
  expect(retry.headers.get('x-request-id')).toBe(r.headers.get('x-request-id'))
  expect(((await retry.json()) as any).receipt.costMicros).toBe(170)
  expect(
    (await post({ ...chat, temperature: 0 }, undefined, headers)).status
  ).toBe(409)
  expect(calls).toHaveLength(1)
  expect(calls[0].headers.get('authorization')).toBe('Bearer provider-only')
  expect(calls[0].headers.has('x-litellm-spend-logs-metadata')).toBe(false)
  expect(await calls[0].json()).toEqual({
    ...chat,
    model: 'sample',
    max_completion_tokens: 64,
  })
  expect((await account.listUsageEvents({})).items).toHaveLength(1)
})
test('untrusted requests never reach the provider', async () => {
  let hits = 0
  const { post, account, token } = await fixture(async () => {
    hits++
    return Response.json(completion())
  })
  for (const extra of [
    { n: 2 },
    { store: true },
    { max_tokens: 65 },
    { model: 'denied' },
    { metadata: { tenant: 'b' } },
    { stream_options: { include_usage: true } },
  ])
    expect((await post({ ...chat, ...extra })).status).toBeGreaterThanOrEqual(
      400
    )
  expect(
    (
      await post(
        { input: 'x', model: 'demo', previous_response_id: 'y' },
        'responses'
      )
    ).status
  ).toBe(400)
  expect(
    (await post(chat, undefined, { authorization: 'Bearer invalid' })).status
  ).toBe(401)
  expect(
    (await post(chat, undefined, { authorization: 'Bearer ' + token })).status
  ).toBe(403)
  await account.createBudget({
    rule: { id: 'b', period: '1d', limitMicros: 1, enforcement: 'reserved' },
    idempotencyKey: 'cap',
  })
  expect((await post(chat)).status).toBe(402)
  expect(hits).toBe(0)
})
test('a provider charge is distinct from the rate calculation and never exposed in raw usage', async () => {
  const { post, account } = await fixture(
    async () => {
      const c = completion()
      return Response.json({
        ...c,
        usage: { ...c.usage, cost: 0.000123, cost_details: { private: 1 } },
        metadata: { secret: 'private' },
      })
    },
    {
      report: {
        authority: 'provider',
        unit: 'USD',
        scope: 'attempt',
        payer: 'byok',
        includesFees: false,
        allowZero: false,
        absoluteToleranceMicros: 0,
        relativeTolerancePpm: 0,
      },
    }
  )
  const r = await post(chat)
  expect(r.headers.get('x-gateway-cost-micros')).toBe('123')
  expect(await r.text()).not.toContain('private')
  const [e] = (await account.listUsageEvents({})).items
  expect(e.calculatedCostMicros).toBe(170)
  expect(e.reportedCostMicros).toBe(123)
  expect(e.usage?.reasoningTokens).toBe(4)
})
test('disconnect before headers and provider failure both preserve pending exposure', async () => {
  let started!: () => void
  const ready = new Promise<void>((resolve) => {
    started = resolve
  })
  let hits = 0
  const { post, account } = await fixture(async (req) => {
    if (hits++) return new Response('private', { status: 500 })
    started()
    return await new Promise<Response>((_, reject) =>
      req.signal.addEventListener('abort', () => reject(req.signal.reason))
    )
  })
  const ctl = new AbortController()
  const waiting = post(chat, undefined, {}, ctl.signal)
  await ready
  ctl.abort()
  expect((await waiting).status).toBeGreaterThanOrEqual(400)
  const response = await post(chat)
  expect(response.status).toBe(502)
  expect(await response.text()).not.toContain('private')
  expect((await account.accountingHealth()).unresolved).toBe(2)
  expect(hits).toBe(2)
})
test('a text-only Responses alias uses the Vercel Chat adapter once and rejects unsupported conversion', async () => {
  const { gateway, key } = await fixture(
    async () => {
      throw Error()
    },
    { capabilities: ['responses'] }
  )
  const { createApplication, inference: handle } =
    await import('./application.js')
  let hits = 0
  await createApplication(
    gateway,
    () => ({
      baseURL: 'https://fixture.invalid/v1',
      apiKey: 'private',
      adapter: 'vercel-chat',
    }),
    async (req) => {
      hits++
      expect(req.url).toBe('https://fixture.invalid/v1/chat/completions')
      const body = (await req.json()) as any
      expect(body.model).toBe('sample')
      expect(body.max_tokens).toBe(64)
      expect(body.messages).toEqual([
        { role: 'system', content: 'briefly' },
        { role: 'user', content: 'city' },
      ])
      return Response.json(completion())
    }
  )
  const call = (input: unknown) =>
    handle(
      new Request('http://localhost/v1/responses', {
        method: 'POST',
        headers: {
          authorization: 'Bearer ' + key,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ input, model: 'demo', instructions: 'briefly' }),
      })
    )
  const r = await call('city')
  expect(r.status).toBe(200)
  expect(r.headers.get('x-gateway-cost-micros')).toBe('170')
  expect(((await r.json()) as any).output[0].content[0].text).toBe('hello')
  expect(
    (
      await call([
        { type: 'function_call_output', call_id: 'abc', output: 'r' },
      ])
    ).status
  ).toBe(400)
  expect(hits).toBe(1)
})
test('the caller can return an emitted tool item in a stateless second turn', async () => {
  const { provider } = await import('./provider.js')
  const { post, account } = await fixture(provider)
  const tool = {
    name: 'lookup',
    parameters: {
      type: 'object',
      properties: { city: { type: 'string' } },
      required: ['city'],
    },
  }
  const initial = { model: 'demo', input: [{ role: 'user', content: 'city' }] }
  const start = await post(
    { ...initial, tools: [{ type: 'function', ...tool }] },
    'responses'
  )
  expect(start.status).toBe(200)
  const item = ((await start.json()) as any).output[0]
  const finish = await post(
    {
      ...initial,
      input: [
        ...initial.input,
        item,
        {
          type: 'function_call_output',
          call_id: item.call_id,
          output: 'Paris',
        },
      ],
    },
    'responses'
  )
  expect(finish.status).toBe(200)
  const first = await post({
    ...chat,
    tools: [{ type: 'function', function: tool }],
  })
  const reply = ((await first.json()) as any).choices[0].message
  expect(
    (
      await post({
        ...chat,
        messages: [
          ...chat.messages,
          reply,
          {
            role: 'tool',
            tool_call_id: reply.tool_calls[0].id,
            content: 'Paris',
          },
        ],
      })
    ).status
  ).toBe(200)
  expect((await account.accountingHealth()).position).toBe(4)
})
test('streamed and buffered Responses use the same reported price without exposing private evidence', async () => {
  const { provider } = await import('./provider.js')
  const { post, account } = await fixture(
    async (r) => {
      const value = (await r.json()) as object
      return provider(
        new Request(r.url, {
          method: 'POST',
          body: JSON.stringify({ ...value, model: 'fixture/sample' }),
        })
      )
    },
    {
      report: {
        authority: 'provider',
        unit: 'USD',
        scope: 'attempt',
        payer: 'byok',
        includesFees: false,
        allowZero: false,
        absoluteToleranceMicros: 0,
        relativeTolerancePpm: 0,
      },
    }
  )
  for (const stream of [false, true]) {
    const r = await post({ input: 'city', stream, model: 'demo' }, 'responses')
    const out = await r.text()
    expect(out).toContain('completed')
    expect(out).not.toContain('cost')
    expect(out).not.toContain('fixture/sample')
  }
  const events = (await account.listUsageEvents({})).items
  expect(events.map((e) => e.providerCostMicros)).toEqual([123, 123])
  expect(events.map((e) => e.usage?.cacheReadTokens)).toEqual([60, 60])
})
