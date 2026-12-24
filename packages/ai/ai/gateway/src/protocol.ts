import { z } from 'zod'
import { Validator, type Schema } from '@cfworker/json-schema'
import { identifier, type Evidence } from '@pikku/addon-ai'
import { BadGatewayError, BadRequestError } from '#pikku/error'
export class UpstreamError extends BadGatewayError {}
export function check(value: unknown): asserts value {
  if (!value) throw new UpstreamError()
}
const name = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const count = z.number().int().positive()
const schema = z.record(z.string(), z.unknown())
const fn = z.strictObject({
  name,
  parameters: schema,
  description: z.string().optional(),
  strict: z.boolean().nullish(),
})
const format = z.strictObject({
  name,
  schema,
  strict: z.boolean().optional(),
  description: z.string().optional(),
})
const common = {
  // Legacy runner attribution is untrusted. Only the authenticated lease
  // sets ledger dimensions, and provider requests carry neither label.
  metadata: z
    .strictObject({
      agent_id: identifier.optional(),
      run_id: identifier.optional(),
    })
    .optional(),
  model: identifier,
  stream: z.boolean().optional(),
  temperature: z.number().min(0).max(2).optional(),
  top_p: z.number().min(0).max(1).optional(),
  store: z.literal(false).optional(),
  parallel_tool_calls: z.boolean().optional(),
}
const call = z.strictObject({ name, arguments: z.string() })
const text = z.strictObject({ type: z.literal('text'), text: z.string() })
const message = z
  .strictObject({
    role: z.enum(['user', 'system', 'developer', 'assistant', 'tool']),
    content: z.union([z.string(), z.array(text).min(1)]).nullish(),
    tool_call_id: identifier.optional(),
    tool_calls: z
      .array(
        z.strictObject({
          id: identifier,
          type: z.literal('function'),
          function: call,
        })
      )
      .min(1)
      .optional(),
  })
  .refine(
    (m) =>
      (m.content != null || !!m.tool_calls) &&
      (m.role === 'tool') === !!m.tool_call_id &&
      (!m.tool_calls || m.role === 'assistant')
  )
const choice = z.enum(['auto', 'required', 'none'])
export const chat = z.strictObject({
  ...common,
  messages: z.array(message).min(1).max(2048),
  n: z.literal(1).optional(),
  stream_options: z.strictObject({ include_usage: z.boolean() }).optional(),
  max_tokens: count.optional(),
  max_completion_tokens: count.optional(),
  tools: z
    .array(z.strictObject({ type: z.literal('function'), function: fn }))
    .max(128)
    .optional(),
  tool_choice: z
    .union([
      choice,
      z.strictObject({
        type: z.literal('function'),
        function: fn.pick({ name: true }),
      }),
    ])
    .optional(),
  response_format: z
    .union([
      z.strictObject({ type: z.enum(['text', 'json_object']) }),
      z.strictObject({ type: z.literal('json_schema'), json_schema: format }),
    ])
    .optional(),
})
const item = z.union([
  z.strictObject({
    type: z.literal('message').optional(),
    role: z.enum(['user', 'developer', 'system', 'assistant']),
    content: z.union([
      z.string(),
      z
        .array(
          z.strictObject({
            type: z.enum(['input_text', 'output_text']),
            text: z.string(),
          })
        )
        .min(1),
    ]),
  }),
  call.extend({
    type: z.literal('function_call'),
    call_id: identifier,
    id: identifier.optional(),
    status: z.literal('completed').optional(),
  }),
  z.strictObject({
    type: z.literal('function_call_output'),
    call_id: identifier,
    output: z.string(),
  }),
])
export const responses = z.strictObject({
  ...common,
  instructions: z.string().optional(),
  input: z.union([z.string(), z.array(item).min(1).max(2048)]),
  max_output_tokens: count.optional(),
  tools: z
    .array(fn.extend({ type: z.literal('function') }))
    .max(128)
    .optional(),
  tool_choice: z
    .union([choice, z.strictObject({ type: z.literal('function'), name })])
    .optional(),
  text: z
    .strictObject({
      format: z.union([
        format.extend({ type: z.literal('json_schema') }),
        z.strictObject({ type: z.enum(['text', 'json_object']) }),
      ]),
    })
    .optional(),
})
// Only accept a bounded schema vocabulary. Untrusted regular expressions,
// recursive references and combinators must never run on the request thread.
function validator(input: Record<string, unknown>, depth = 0): Validator {
  if (depth > 10) throw new BadRequestError()
  const s = z
    .strictObject({
      type: z.enum([
        'object',
        'array',
        'number',
        'integer',
        'string',
        'boolean',
        'null',
      ]),
      description: z.string().optional(),
      properties: z.record(name, schema).optional(),
      required: z.array(name).optional(),
      additionalProperties: z.boolean().optional(),
      items: schema.optional(),
      enum: z
        .array(z.union([z.string(), z.number(), z.boolean(), z.null()]))
        .max(128)
        .optional(),
      title: z.string().optional(),
      $schema: z.string().optional(),
    })
    .parse(input)
  for (const child of Object.values(s.properties ?? {}))
    validator(child, depth + 1)
  if (s.items) validator(s.items, depth + 1)
  return new Validator(s as Schema)
}
export type Endpoint = 'chat' | 'responses'
export type InferenceRequest =
  | { endpoint: 'chat'; body: z.output<typeof chat> }
  | { endpoint: 'responses'; body: z.output<typeof responses> }

// Pikku has already validated the body against the endpoint's input schema.
export function parseInput(request: InferenceRequest) {
  const { endpoint, body } = request
  const c = endpoint === 'chat' ? body : undefined
  const r = endpoint === 'responses' ? body : undefined
  delete body.metadata
  if (
    (c?.stream_options && !c.stream) ||
    (c?.max_completion_tokens && c.max_tokens)
  )
    throw new BadRequestError()
  const tools = new Map<string, Validator>()
  for (const f of c?.tools?.map((t) => t.function) ?? r?.tools ?? []) {
    if (tools.has(f.name) || f.parameters.type !== 'object')
      throw new BadRequestError()
    tools.set(f.name, validator(f.parameters))
  }
  const selected = body.tool_choice
  if (
    (typeof selected === 'object' &&
      !tools.has(
        'function' in selected ? selected.function.name : selected.name
      )) ||
    (selected === 'required' && !tools.size)
  )
    throw new BadRequestError()
  const format = c?.response_format ?? r?.text?.format
  const output =
    format?.type === 'json_schema'
      ? validator(
          'json_schema' in format ? format.json_schema.schema : format.schema
        )
      : undefined
  return {
    body,
    endpoint,
    tools,
    output,
    includeUsage: c?.stream_options?.include_usage === true,
    maxOutputTokens:
      c?.max_completion_tokens ?? c?.max_tokens ?? r?.max_output_tokens,
    model: {
      model: body.model,
      endpoint,
      stream: !!body.stream,
      tools:
        tools.size > 0 ||
        !!c?.messages.some((m) => m.tool_calls || m.tool_call_id) ||
        !!(
          Array.isArray(r?.input) &&
          r.input.some((i) => i.type?.startsWith('function_'))
        ),
      structuredOutput: !!format && format.type !== 'text',
    },
    upstream(model: string, max: number) {
      if (c)
        return {
          ...c,
          model,
          ...(c.max_tokens ? {} : { max_completion_tokens: max }),
          ...(c.stream ? { stream_options: { include_usage: true } } : {}),
        }
      return { ...r, model, store: false, max_output_tokens: max }
    },
  }
}
export type Input = ReturnType<typeof parseInput>
export function validateCall(input: Input, name: string, args: string) {
  const selected = input.body.tool_choice
  if (typeof selected === 'object')
    check(
      name === ('function' in selected ? selected.function.name : selected.name)
    )
  const v = input.tools.get(name)
  check(
    v && input.body.tool_choice !== 'none' && v.validate(JSON.parse(args)).valid
  )
}
export function validateText(input: Input, text: string) {
  if (input.output) check(input.output.validate(JSON.parse(text)).valid)
}
const counter = z.number().int().nonnegative()
export function capture(evidence: Evidence, raw: any, endpoint: Endpoint) {
  if (raw == null) return
  if (evidence.usage || evidence.error) {
    evidence.error = 'conflicting_usage'
    throw new UpstreamError()
  }
  const [i, o] =
    endpoint === 'chat'
      ? ['prompt_tokens', 'completion_tokens']
      : ['input_tokens', 'output_tokens']
  try {
    const inputTokens = counter.parse(raw[i]),
      outputTokens = counter.parse(raw[o])
    check(
      raw.total_tokens === undefined ||
        raw.total_tokens === inputTokens + outputTokens
    )
    const reads = raw[i + '_details']?.cached_tokens
    const reasoning = raw[o + '_details']?.reasoning_tokens
    const writes = raw[i + '_details']?.cache_write_tokens
    evidence.usage = {
      inputTokens,
      outputTokens,
      cacheReadTokens: reads,
      cacheWriteTokens: writes,
      reasoningTokens: reasoning,
    }
    if (raw.cost !== undefined) {
      check(typeof raw.cost === 'string' || typeof raw.cost === 'number')
      evidence.reportedCost = String(raw.cost)
    }
  } catch (e) {
    evidence.error = 'invalid_usage'
    throw e
  }
}
export function verifyResponse(input: Input, data: any) {
  check(
    data.object === 'response' &&
      Array.isArray(data.output) &&
      ['completed', 'incomplete'].includes(data.status) &&
      !data.error
  )
  const calls = new Set<string>()
  let text = ''
  for (const item of data.output) {
    if (item.type === 'function_call') {
      check(
        data.status === 'completed' &&
          typeof item.call_id === 'string' &&
          item.call_id.length &&
          !calls.has(item.call_id)
      )
      calls.add(item.call_id)
      validateCall(input, item.name, item.arguments)
    } else if (item.type === 'message') {
      for (const part of item.content)
        if (part.type === 'output_text') text += part.text
    } else check(item.type === 'reasoning')
  }
  check(input.body.parallel_tool_calls !== false || calls.size <= 1)
  if (
    data.status === 'completed' &&
    !data.output.some((i: any) => i.type === 'function_call')
  )
    validateText(input, text)
}
export function verifyChat(
  input: Input,
  reason: string,
  calls: { name: string; arguments: string }[],
  text: string
) {
  check(['stop', 'length', 'content_filter', 'tool_calls'].includes(reason))
  check((reason === 'tool_calls') === calls.length > 0)
  check(input.body.parallel_tool_calls !== false || calls.length <= 1)
  for (const call of calls) validateCall(input, call.name, call.arguments)
  if (reason === 'stop') validateText(input, text)
}
export function clean(data: any, alias: string) {
  const { metadata, usage, model, ...rest } = data
  if (usage) {
    const counts: Record<string, unknown> = {}
    for (const name of [
      'prompt_tokens',
      'completion_tokens',
      'input_tokens',
      'output_tokens',
      'total_tokens',
    ]) {
      if (usage[name] === undefined) continue
      counts[name] = usage[name]
      const key = name + '_details'
      if (usage[key])
        counts[key] = Object.fromEntries(
          ['cached_tokens', 'cache_write_tokens', 'reasoning_tokens']
            .filter((k) => usage[key][k] !== undefined)
            .map((k) => [k, usage[key][k]])
        )
    }
    rest.usage = counts
  }
  if (model) rest.model = alias
  return rest
}
export function buffered(input: Input, evidence: Evidence, data: any) {
  capture(evidence, data.usage, input.endpoint)
  check(!data.error)
  if (input.endpoint === 'chat') {
    check(data.object === 'chat.completion' && data.choices.length === 1)
    const { message, finish_reason } = data.choices[0]
    check(
      message.role === 'assistant' &&
        (typeof message.content === 'string' ||
          message.tool_calls?.length ||
          message.refusal)
    )
    const ids = new Set<string>()
    for (const entry of message.tool_calls ?? []) {
      check(
        entry.type === 'function' &&
          typeof entry.id === 'string' &&
          entry.id.length &&
          !ids.has(entry.id)
      )
      ids.add(entry.id)
    }
    verifyChat(
      input,
      finish_reason,
      (message.tool_calls ?? []).map((t: any) => t.function),
      message.content
    )
  } else verifyResponse(input, data)
  return clean(data, input.model.model)
}
