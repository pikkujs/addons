import { createOpenAI } from '@ai-sdk/openai'
import { CostError, type Evidence } from '@pikku/addon-ai'
import { type Input, check, capture } from './protocol.js'
import type { Transport, Binding } from './http.js'

// This adapter only advertises buffered stateless Responses text. Tool loops,
// stored state, and streaming require different terminal and usage contracts.
export function translate(
  input: Input,
  binding: Binding,
  transport: Transport,
  model: string,
  limit: number,
  signal: AbortSignal
) {
  const body = input.body
  if (
    !('input' in body) ||
    body.stream ||
    body.tools ||
    body.text ||
    body.parallel_tool_calls !== undefined ||
    body.tool_choice !== undefined
  )
    throw new CostError('unsupported_capability', 'Unsupported conversion')
  const messages =
    typeof body.input === 'string'
      ? [{ role: 'user' as const, content: body.input }]
      : body.input
  const prompt = messages.map((m) => {
    if (
      !('role' in m) ||
      m.role === 'developer' ||
      typeof m.content !== 'string'
    )
      throw new CostError('unsupported_capability', 'Text messages required')
    if (m.role === 'system') return { role: m.role, content: m.content }
    return {
      role: m.role,
      content: [{ type: 'text' as const, text: m.content }],
    }
  })
  if (body.instructions !== undefined)
    prompt.unshift({ role: 'system', content: body.instructions })
  let dispatched = false
  const client = createOpenAI({
    baseURL: binding.baseURL,
    apiKey: binding.apiKey ?? 'local',
    fetch: Object.assign(
      async (url: RequestInfo | URL, init?: RequestInit) => {
        check(
          !dispatched && String(url) === binding.baseURL + '/chat/completions'
        )
        dispatched = true
        const req = new Request(url, { ...init, redirect: 'error', signal })
        if (!binding.apiKey) req.headers.delete('authorization')
        return transport(req)
      },
      { preconnect: fetch.preconnect }
    ),
  })
  return async (evidence: Evidence) => {
    const response = await client
      .chat(model)
      .doGenerate({
        prompt,
        abortSignal: signal,
        maxOutputTokens: limit,
        temperature: body.temperature,
        topP: body.top_p,
      })
    const raw = response.response?.body as { usage?: unknown }
    capture(evidence, raw?.usage, 'chat')
    const id = response.response?.headers?.['x-request-id']
    if (id && /^[A-Za-z0-9._:/-]{1,256}$/.test(id))
      evidence.providerRequestId = id
    check(
      !response.warnings.length &&
        response.finishReason.unified === 'stop' &&
        response.content.length === 1
    )
    const part = response.content[0]
    check(part.type === 'text')
    const u = evidence.usage!
    check(u)
    return {
      object: 'response',
      id: 'resp_' + crypto.randomUUID(),
      created_at: Math.floor(Date.now() / 1000),
      status: 'completed',
      model: body.model,
      store: false,
      output: [
        {
          id: 'msg_' + crypto.randomUUID(),
          type: 'message',
          role: 'assistant',
          status: 'completed',
          content: [{ type: 'output_text', text: part.text, annotations: [] }],
        },
      ],
      usage: {
        input_tokens: u.inputTokens,
        output_tokens: u.outputTokens,
        total_tokens: u.inputTokens + u.outputTokens,
        input_tokens_details: { cached_tokens: u.cacheReadTokens },
        output_tokens_details: { reasoning_tokens: u.reasoningTokens },
      },
    }
  }
}
