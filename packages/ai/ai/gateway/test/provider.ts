const event = (x: any, kind = '') =>
  (kind ? 'event: ' + kind + '\n' : '') + 'data: ' + JSON.stringify(x) + '\n\n'
const sse = (data: string) =>
  new Response(data, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
    },
  })
const usage = {
  prompt_tokens: 100,
  completion_tokens: 12,
  total_tokens: 112,
  prompt_tokens_details: { cached_tokens: 60 },
  completion_tokens_details: { reasoning_tokens: 4 },
}

export async function provider(req: Request) {
  const path = new URL(req.url).pathname
  const body = (await req.json()) as any
  if (body.metadata) throw Error('Attribution escaped')
  const { model, stream } = body
  const name = 'lookup',
    args = { city: 'Paris' },
    text =
      body.response_format || body.text?.format ? JSON.stringify(args) : 'hello'
  const isTool = !!body.tools?.length
  const key = crypto.randomUUID()
  const ts = Math.floor(Date.now() / 1000)
  if (path.endsWith('/responses')) {
    const base = {
      id: 'resp_' + key,
      object: 'response',
      model,
      created_at: ts,
    }
    const item = isTool
      ? {
          type: 'function_call',
          name,
          arguments: JSON.stringify(args),
          call_id: 'call_demo',
          id: 'fc_demo',
          status: 'completed',
        }
      : {
          type: 'message',
          role: 'assistant',
          id: 'msg_demo',
          content: [{ type: 'output_text', text, annotations: [] }],
          status: 'completed',
        }
    const result = {
      ...base,
      status: 'completed',
      output: [item],
      usage: {
        ...(model?.includes('/')
          ? {
              cost: 0.000123,
              cost_details: {
                upstream_inference_cost: null,
                upstream_inference_input_cost: 0.00004,
                upstream_inference_output_cost: 0.000083,
              },
            }
          : {}),
        input_tokens: 100,
        input_tokens_details: { cached_tokens: 60 },
        output_tokens: 12,
        output_tokens_details: { reasoning_tokens: 4 },
        total_tokens: 112,
      },
    }
    if (!stream) return Response.json(result)
    let seq = 0
    const emit = (type: string, data: object) =>
      event({ type, sequence_number: seq++, ...data }, type)
    let wire = emit('response.created', {
      response: { ...base, status: 'in_progress', output: [] },
    })
    wire += emit('response.output_item.added', {
      output_index: 0,
      item: {
        ...item,
        status: 'in_progress',
        ...(isTool ? { arguments: '' } : { content: [] }),
      },
    })
    if (isTool) {
      wire += emit('response.function_call_arguments.delta', {
        output_index: 0,
        item_id: item.id,
        delta: item.arguments,
      })
      wire += emit('response.function_call_arguments.done', {
        output_index: 0,
        item_id: item.id,
        arguments: item.arguments,
      })
    } else {
      wire += emit('response.content_part.added', {
        item_id: item.id,
        content_index: 0,
        output_index: 0,
        part: { type: 'output_text', annotations: [], text: '' },
      })
      wire += emit('response.output_text.delta', {
        output_index: 0,
        content_index: 0,
        item_id: item.id,
        delta: text,
      })
      wire += emit('response.output_text.done', {
        output_index: 0,
        content_index: 0,
        item_id: item.id,
        text,
      })
    }
    wire += emit('response.output_item.done', { output_index: 0, item })
    return sse(wire + emit('response.completed', { response: result }))
  }
  if (path.endsWith('/chat/completions')) {
    const stats = model?.includes('/') ? { ...usage, cost: 0.000123 } : usage
    const base = { id: 'chatcmpl-' + key, model, created: ts }
    const role = 'assistant',
      fn = { name, arguments: JSON.stringify(args) }
    const msg = isTool
      ? {
          role,
          content: null,
          tool_calls: [
            {
              id: 'call_demo',
              type: 'function',
              function: fn,
              ...(stream ? { index: 0 } : {}),
            },
          ],
        }
      : { role, content: text }
    const finish_reason = isTool ? 'tool_calls' : 'stop'
    if (!stream)
      return Response.json({
        ...base,
        object: 'chat.completion',
        choices: [{ index: 0, message: msg, finish_reason }],
        usage: stats,
      })
    const chunks = [
      { choices: [{ index: 0, delta: msg, finish_reason: null }] },
      { choices: [{ index: 0, delta: {}, finish_reason }] },
      { choices: [], usage: stats },
    ]
    return sse(
      chunks
        .map((x) => event({ ...base, object: 'chat.completion.chunk', ...x }))
        .join('') + 'data: [DONE]\n\n'
    )
  }
  throw new Error('Unexpected upstream')
}
