import { EventSourceParserStream } from 'eventsource-parser/stream'
import type { Evidence } from '@pikku/addon-ai'
import {
  check,
  clean,
  verifyResponse,
  verifyChat,
  capture,
  type Input,
} from './protocol.js'

const responseEvents = new Set([
  'response.created',
  'response.in_progress',
  'response.output_item.added',
  'response.output_item.done',
  'response.content_part.added',
  'response.content_part.done',
  'response.output_text.delta',
  'response.output_text.done',
  'response.function_call_arguments.delta',
  'response.function_call_arguments.done',
  'response.refusal.delta',
  'response.refusal.done',
  'response.completed',
  'response.failed',
  'response.incomplete',
])
const encode = new TextEncoder()
function event(data: any) {
  const type = data.type ? 'event: ' + data.type + '\n' : ''
  return encode.encode(
    type + 'data: ' + (data === '[DONE]' ? data : JSON.stringify(data)) + '\n\n'
  )
}
type Call = { name: string; arguments: string }
export function stream(
  input: Input,
  body: ReadableStream<Uint8Array<ArrayBuffer>>,
  evidence: Evidence,
  abort: AbortController,
  finish: (status: Evidence['outcome']) => Promise<number>
) {
  const reader = body
    .pipeThrough(new TextDecoderStream('utf-8', { fatal: true }))
    .pipeThrough(
      new EventSourceParserStream({
        onError: 'terminate',
        maxBufferSize: 1048576,
      })
    )
    .getReader()
  const chat = input.endpoint === 'chat'
  const calls = new Map<number, Call>()
  const ids = new Set<string>()
  const responseCalls = new Map<
    number,
    Call & { id: string; call_id: string }
  >()
  const pending: any[] = []
  let reason = '',
    text = '',
    id = '',
    sequence = -1,
    total = 0
  let closed = false
  const stop = () => {
    void reader.cancel().catch(() => {})
  }
  abort.signal.addEventListener('abort', stop, { once: true })
  async function next() {
    while (true) {
      const { value, done } = await reader.read()
      check(!done)
      const { data, event: type } = value
      total += data.length
      check(total <= 8 * 1024 * 1024)
      if (data === '[DONE]') {
        check(chat && reason)
        verifyChat(input, reason, [...calls.values()], text)
        return { terminal: true, frames: [...pending, '[DONE]'] }
      }
      const frame = JSON.parse(data)
      check(!frame.error)
      if (chat) {
        check(
          frame.object === 'chat.completion.chunk' &&
            frame.type === undefined &&
            typeof frame.id === 'string' &&
            (!id || frame.id === id)
        )
        id = frame.id
        capture(evidence, frame.usage, input.endpoint)
        const chunk = clean(frame, input.model.model)
        if (!input.includeUsage) delete chunk.usage
        if (frame.choices.length === 0) {
          check(frame.usage)
          if (input.includeUsage) pending.push(chunk)
          continue
        }
        check(!reason && frame.choices.length === 1)
        const choice = frame.choices[0]
        check(choice.index === 0 && choice.delta)
        const { delta, finish_reason } = choice
        text += delta.content ?? ''
        for (const part of delta.tool_calls ?? []) {
          check(
            Number.isSafeInteger(part.index) &&
              part.index >= 0 &&
              part.index < 128
          )
          if (!calls.has(part.index)) {
            check(
              part.type === 'function' &&
                typeof part.id === 'string' &&
                part.id.length &&
                !ids.has(part.id)
            )
            ids.add(part.id)
          } else check(part.id == null)
          const current = calls.get(part.index) ?? { name: '', arguments: '' }
          current.name += part.function?.name ?? ''
          current.arguments += part.function?.arguments ?? ''
          calls.set(part.index, current)
        }
        if (finish_reason != null) {
          check(typeof finish_reason === 'string' && finish_reason.length)
          reason = finish_reason
          pending.push(chunk)
          continue
        }
        if (delta.tool_calls || pending.length) {
          pending.push(chunk)
          continue
        }
        return { terminal: false, frames: [chunk] }
      }
      check(responseEvents.has(frame.type) && (!type || type === frame.type))
      if (frame.sequence_number !== undefined) {
        check(
          Number.isSafeInteger(frame.sequence_number) &&
            frame.sequence_number === sequence + 1
        )
        sequence = frame.sequence_number
      }
      if (!id) {
        check(
          frame.type === 'response.created' &&
            frame.response?.status === 'in_progress' &&
            typeof frame.response.id === 'string'
        )
        id = frame.response.id
      } else check(frame.type !== 'response.created')
      if (frame.response) {
        check(frame.response.id === id)
        capture(evidence, frame.response.usage, input.endpoint)
        frame.response = clean(frame.response, input.model.model)
      }
      if (frame.type === 'response.failed') {
        check(frame.response?.status === 'failed')
        return {
          terminal: true,
          failed: true,
          frames: [
            {
              type: 'response.failed',
              sequence_number: frame.sequence_number,
              response: {
                id,
                object: 'response',
                model: input.model.model,
                status: 'failed',
                output: [],
                error: {
                  code: 'provider_error',
                  message: 'Provider request failed',
                },
              },
            },
          ],
        }
      }
      if (frame.item)
        check(
          ['function_call', 'message', 'reasoning'].includes(frame.item.type)
        )
      const index = frame.output_index
      if (
        frame.item?.type === 'function_call' &&
        frame.type === 'response.output_item.added'
      ) {
        const item = frame.item
        check(
          Number.isSafeInteger(index) &&
            index >= 0 &&
            index < 128 &&
            !responseCalls.has(index)
        )
        check(
          typeof item.id === 'string' &&
            typeof item.call_id === 'string' &&
            input.tools.has(item.name)
        )
        responseCalls.set(index, {
          id: item.id,
          call_id: item.call_id,
          name: item.name,
          arguments: item.arguments ?? '',
        })
      } else if (frame.type.startsWith('response.function_call_arguments.')) {
        const c = responseCalls.get(index)
        check(c && c.id === frame.item_id)
        if (frame.type.endsWith('.delta')) {
          check(typeof frame.delta === 'string')
          c.arguments += frame.delta
        } else
          check(frame.type.endsWith('.done') && c.arguments === frame.arguments)
      } else if (frame.item?.type === 'function_call') {
        const c = responseCalls.get(index)
        check(
          c &&
            c.id === frame.item.id &&
            c.call_id === frame.item.call_id &&
            c.arguments === frame.item.arguments &&
            c.name === frame.item.name
        )
      }
      if (
        frame.type === 'response.completed' ||
        frame.type === 'response.incomplete'
      ) {
        check(frame.type === 'response.' + frame.response.status)
        verifyResponse(input, frame.response)
        for (const [index, c] of responseCalls) {
          const item = frame.response.output[index]
          check(
            item?.type === 'function_call' &&
              item.id === c.id &&
              item.call_id === c.call_id &&
              item.name === c.name &&
              item.arguments === c.arguments
          )
        }
        return { terminal: true, frames: [...pending, frame] }
      }
      // Hold every subsequent event once a tool starts. The terminal output
      // must agree with the deltas before a client can act on its arguments.
      if (
        frame.type.includes('function_call') ||
        frame.item?.type === 'function_call' ||
        pending.length
      ) {
        pending.push(frame)
        continue
      }
      return { terminal: false, frames: [frame] }
    }
  }
  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          const { terminal, frames, failed } = await next()
          abort.signal.throwIfAborted()
          if (terminal) await finish(failed ? 'failed' : 'completed')
          if (closed) return
          for (const frame of frames) controller.enqueue(event(frame))
          if (terminal) {
            closed = true
            stop()
            controller.close()
          }
        } catch {
          stop()
          let code = abort.signal.aborted
            ? 'upstream_timeout'
            : 'provider_error'
          try {
            await finish(abort.signal.aborted ? 'cancelled' : 'failed')
          } catch {
            code = 'accounting_unavailable'
          }
          if (!closed) {
            closed = true
            const error = {
              message: 'Gateway stream interrupted',
              code,
              type: 'gateway_error',
            }
            controller.enqueue(
              event(chat ? { error } : { ...error, type: 'error' })
            )
            controller.close()
          }
        }
      },
      async cancel() {
        closed = true
        abort.abort()
        stop()
        await finish('cancelled').catch(() => {})
      },
    },
    { highWaterMark: 0 }
  )
}
