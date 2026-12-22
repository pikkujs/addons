const model = 'gpt-5'
const usage = {
  prompt_tokens: 100,
  completion_tokens: 12,
  total_tokens: 112,
  prompt_tokens_details: { cached_tokens: 60 },
  completion_tokens_details: { reasoning_tokens: 4 },
}
const chat = (delta: any = {}, finish_reason: any = null) => ({
  id: 'chatcmpl-fixture',
  object: 'chat.completion.chunk',
  created: 123,
  model,
  choices: [{ index: 0, delta, finish_reason }],
})
const tool = (index: number, args: string, start = false) =>
  chat({
    tool_calls: [
      {
        index,
        ...(start ? { id: 'call' + index, type: 'function' } : {}),
        function: { ...(start ? { name: 'lookup' } : {}), arguments: args },
      },
    ],
  })
const text = chat({ role: 'assistant', content: 'café🚒' })
const end = chat({}, 'stop'),
  tail = { ...chat(), choices: [], usage },
  done = '[DONE]'
const base = {
  object: 'response',
  id: 'resp_1',
  created_at: 123,
  model,
  output: [],
}
const created = {
  type: 'response.created',
  response: { ...base, status: 'in_progress' },
}
const complete = {
  type: 'response.completed',
  response: {
    ...base,
    status: 'completed',
    usage: {
      input_tokens: 100,
      output_tokens: 12,
      total_tokens: 112,
      input_tokens_details: { cached_tokens: 60 },
      output_tokens_details: { reasoning_tokens: 4 },
    },
  },
}
export const cases = {
  chat: {
    normal: [text, end, tail, done],
    noUsage: [text, end, done],
    lateError: [
      text,
      end,
      {
        error: {
          message: 'failure',
          type: 'server_error',
          code: 'server_error',
        },
      },
      done,
    ],
    truncated: [text],
    doneOnly: [text, done],
    usageOnly: [text, tail, done],
    missingDone: [text, end, tail],
    unknown: [text, chat({}, 'surprise'), done],
    error: [
      text,
      {
        error: {
          message: 'provider broke',
          type: 'server_error',
          code: 'server_error',
        },
      },
      done,
    ],
    tools: [
      tool(0, '{"c', true),
      tool(1, '{"b', true),
      tool(0, '":1}'),
      tool(1, '":2}'),
      chat({}, 'tool_calls'),
      tail,
      done,
    ],
    brokenTool: [tool(0, '{"a":', true), chat({}, 'tool_calls'), tail, done],
    malformed: [text, '{bad json', end, tail, done],
  },
  responses: {
    normal: [created, complete],
    broken: [created, '{oops', complete],
    truncated: [created],
    failed: [
      created,
      {
        type: 'response.failed',
        response: {
          ...base,
          status: 'failed',
          error: { code: 'server_error', message: 'provider broke' },
        },
      },
    ],
    length: [
      created,
      {
        ...complete,
        type: 'response.incomplete',
        response: {
          ...complete.response,
          status: 'incomplete',
          incomplete_details: { reason: 'max_output_tokens' },
        },
      },
    ],
  },
}
