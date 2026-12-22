import { test, expect } from 'bun:test'
import { cases } from './frames.js'
import { chat, fixture } from './fixture.js'
const encoder = new TextEncoder()
function response(frames: unknown[], size: number) {
  const bytes = encoder.encode(
    frames
      .map(
        (f) =>
          'data: ' + (typeof f === 'string' ? f : JSON.stringify(f)) + '\n\n'
      )
      .join('')
  )
  let pos = 0
  return new Response(
    new ReadableStream({
      pull(controller) {
        if (pos >= bytes.length) {
          controller.close()
          return
        }
        controller.enqueue(bytes.slice(pos, pos + size))
        pos += size
      },
    }),
    { headers: { 'content-type': 'text/event-stream' } }
  )
}
const tools = [
  {
    type: 'function',
    function: {
      name: 'lookup',
      parameters: {
        type: 'object',
        properties: { b: { type: 'number' }, c: { type: 'number' } },
        additionalProperties: false,
      },
    },
  },
]
for (const endpoint of ['chat', 'responses'] as const) {
  for (const [name, frames] of Object.entries(cases[endpoint])) {
    test(
      endpoint + ' ' + name + ' whole, seven-byte and single-byte frames',
      async () => {
        let size = 0
        const { post, account } = await fixture(async () =>
          response(frames, size)
        )
        for (size of [100000, 7, 1]) {
          const r =
            endpoint === 'chat'
              ? await post({
                  ...chat,
                  tools,
                  stream: true,
                  stream_options: { include_usage: true },
                })
              : await post(
                  { input: 'city', stream: true, model: 'demo' },
                  'responses'
                )
          const result = await r.text()
          const success = ['normal', 'tools', 'length'].includes(name)
          expect(r.status).toBe(200)
          expect(
            result.includes('[DONE]') ||
              result.includes('response.completed') ||
              result.includes('response.incomplete')
          ).toBe(success)
          expect(
            result.includes('Gateway stream interrupted') ||
              result.includes('response.failed')
          ).toBe(!success)
          if (name === 'brokenTool') expect(result).not.toContain('tool_calls')
          if (name === 'normal' && endpoint === 'chat')
            expect(result).toContain('café🚒')
          const events = await account.listUsageEvents({})
          expect(events.items).toHaveLength([100000, 7, 1].indexOf(size) + 1)
        }
      }
    )
  }
}
test('cancellation closes upstream and accounts without another pull', async () => {
  let aborted = false
  const { post, account } = await fixture(async (req) => {
    req.signal.addEventListener('abort', () => {
      aborted = true
    })
    return response(cases.chat.normal, 1)
  })
  const r = await post({ ...chat, stream: true })
  const reader = r.body!.getReader()
  await reader.read()
  await reader.cancel()
  expect(aborted).toBe(true)
  expect((await account.accountingHealth()).unresolved).toBe(1)
})
test('a stalled reader cannot retain a provider request past its deadline', async () => {
  let pulls = 0,
    stopped = false
  const { account, post } = await fixture(
    async () =>
      new Response(
        new ReadableStream({
          pull(c) {
            pulls++
            c.enqueue(
              encoder.encode(
                'data: ' + JSON.stringify(cases.chat.normal[0]) + '\n\n'
              )
            )
          },
          cancel() {
            stopped = true
          },
        }),
        { headers: { 'content-type': 'text/event-stream' } }
      ),
    { timeoutMs: 100 }
  )
  const r = await post({ ...chat, stream: true })
  const reader = r.body!.getReader()
  await reader.read()
  await Bun.sleep(200)
  expect(pulls).toBeLessThan(12)
  expect(stopped).toBe(true)
  expect((await account.accountingHealth()).unresolved).toBe(1)
  await reader.cancel()
})
test('a completed Responses frame cannot override conflicting streamed tool arguments', async () => {
  const item = {
    id: 'fc1',
    call_id: 'call1',
    name: 'lookup',
    type: 'function_call',
    arguments: '{"b":1}',
  }
  const frames = [
    cases.responses.normal[0],
    {
      type: 'response.output_item.added',
      output_index: 0,
      item: { ...item, arguments: '' },
    },
    {
      type: 'response.function_call_arguments.delta',
      output_index: 0,
      item_id: 'fc1',
      delta: '{"b":2}',
    },
    {
      type: 'response.completed',
      response: { ...cases.responses.normal[1].response, output: [item] },
    },
  ]
  const { post } = await fixture(async () => response(frames, 7))
  const r = await post(
    {
      input: 'city',
      stream: true,
      model: 'demo',
      tools: [{ type: 'function', ...tools[0].function }],
    },
    'responses'
  )
  const s = await r.text()
  expect(s).not.toContain('response.completed')
  expect(s).not.toContain('function_call_arguments')
})
test('duplicate tool identities and unsupported response events fail closed', async () => {
  const toolsFrames = JSON.parse(JSON.stringify(cases.chat.tools))
  toolsFrames[1].choices[0].delta.tool_calls[0].id = 'call0'
  let frames = toolsFrames
  const { post } = await fixture(async () => response(frames, 7))
  const r = await post({ ...chat, stream: true, tools })
  expect(await r.text()).not.toContain('[DONE]')
  frames = [
    cases.responses.normal[0],
    { type: 'response.unknown', secret: 'private' },
    cases.responses.normal[1],
  ]
  const data = await (
    await post({ input: 'city', stream: true, model: 'demo' }, 'responses')
  ).text()
  expect(data).not.toContain('private')
  expect(data).not.toContain('response.completed')
})
