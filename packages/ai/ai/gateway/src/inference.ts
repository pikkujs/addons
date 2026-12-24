import {
  BadGatewayError,
  BadRequestError,
  GatewayTimeoutError,
} from '#pikku/error'
import { translate } from './translate.js'
import { z } from 'zod'
import {
  type Evidence,
  type ModelRoute,
  ModelDeniedError,
} from '@pikku/addon-ai'
import {
  AccountingUnavailableError,
  type GatewayAccount,
} from '@pikku/addon-ai/database'
import {
  buffered,
  check,
  parseInput,
  UpstreamError,
  type Endpoint,
  type InferenceRequest,
} from './protocol.js'
import { stream } from './stream.js'

export type Transport = (request: Request) => Promise<Response>
export type Binding = {
  adapter?: 'vercel-chat' | 'forward'
  baseURL: string
  apiKey?: string
  inputLimit?: number
}
export type Resolve = (
  tenant: string,
  route: ModelRoute,
  endpoint: Endpoint
) => Binding | undefined

async function readJSON(req: Response, max: number) {
  if (
    !req.body ||
    req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json'
  )
    throw new BadGatewayError()
  const reader = req.body.getReader(),
    decoder = new TextDecoder('utf-8', { fatal: true })
  let data = '',
    size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > max) throw new BadGatewayError()
      data += decoder.decode(value, { stream: true })
    }
    return JSON.parse(data + decoder.decode()) as unknown
  } finally {
    void reader.cancel().catch(() => {})
  }
}
async function fingerprint(body: unknown) {
  const canonical = JSON.stringify(body, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]])
        )
      : v
  )
  return new Bun.CryptoHasher('sha256').update(canonical).digest('hex')
}
export async function invoke(
  request: InferenceRequest,
  {
    signal,
    idempotencyKey,
    account,
    resolveRoute,
    transport,
  }: {
    signal: AbortSignal
    idempotencyKey?: string
    account: GatewayAccount
    resolveRoute: Resolve
    transport: Transport
  }
) {
  const { endpoint } = request
  let input
  try {
    input = parseInput(request)
  } catch (error) {
    if (error instanceof z.ZodError) throw new BadRequestError()
    throw error
  }
  const headers = new Headers()
  const result = await account.admitModel(input.model, {
    maxOutputTokens: input.maxOutputTokens,
    idempotencyKey,
    fingerprint: idempotencyKey ? await fingerprint(input.body) : undefined,
  })
  headers.set('x-request-id', result.requestId)
  if (result.kind === 'receipt') {
    const pending = ['admitted', 'dispatched'].includes(result.state)
    return Response.json(
      {
        error: {
          type: 'gateway_error',
          message: 'Request already admitted',
          code: pending ? 'request_pending' : 'request_exists',
        },
        receipt: result,
      },
      { status: 409, headers }
    )
  }
  const { attempt } = result
  const route = attempt.price.route
  const abort = new AbortController()
  const cancel = () => abort.abort()
  const timer = setTimeout(
    () => abort.abort(new DOMException('Deadline expired', 'TimeoutError')),
    route.timeoutMs
  )
  const evidence: Evidence = { dispatched: false, outcome: 'unresolved' }
  let settlement: Promise<number> | undefined
  function finish(outcome: Evidence['outcome']) {
    if (!settlement) {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      settlement = account
        .commit(attempt, { ...evidence, outcome })
        .then((decision) => {
          if (outcome === 'completed' && decision.status !== 'settled')
            throw new AccountingUnavailableError()
          return decision.providerCostMicros ?? 0
        })
    }
    return settlement
  }
  signal.addEventListener('abort', cancel, { once: true })
  try {
    const binding = resolveRoute(account.session.ai.tenantId, route, endpoint)
    if (!binding || route.mode === 'subscription')
      throw new ModelDeniedError('No binding')
    const convert =
      binding.adapter === 'vercel-chat'
        ? translate(
            input,
            binding,
            transport,
            route.upstreamModel,
            attempt.maxOutputTokens,
            abort.signal
          )
        : undefined
    const url =
      binding.baseURL +
      (endpoint === 'chat' ? '/chat/completions' : '/responses')
    const upstream = new Request(url, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        ...(binding.apiKey
          ? { authorization: 'Bearer ' + binding.apiKey }
          : {}),
      },
      body: JSON.stringify(
        input.upstream(route.upstreamModel, attempt.maxOutputTokens)
      ),
      signal: abort.signal,
    })
    signal.throwIfAborted()
    await account.beforeDispatch(attempt, binding.inputLimit)
    abort.signal.throwIfAborted()
    evidence.dispatched = true
    // Cancellation also settles a stream whose client stopped pulling.
    abort.signal.addEventListener(
      'abort',
      () => {
        void finish('cancelled').catch(() => {})
      },
      { once: true }
    )
    if (convert) {
      const value = await convert(evidence)
      abort.signal.throwIfAborted()
      const cost = await finish('completed')
      headers.set('x-gateway-cost-micros', String(cost))
      return Response.json(value, { headers })
    }
    const response = await transport(upstream)
    abort.signal.throwIfAborted()
    const ref = response.headers.get('x-request-id')
    if (ref && /^[A-Za-z0-9._:/-]{1,256}$/.test(ref))
      evidence.providerRequestId = ref
    if (!response.ok || !response.body) {
      void response.body?.cancel().catch(() => {})
      throw new UpstreamError()
    }
    if (input.model.stream) {
      check(
        response.headers.get('content-type')?.split(';')[0] ===
          'text/event-stream'
      )
      headers.set('content-type', 'text/event-stream; charset=utf-8')
      return new Response(
        stream(input, response.body, evidence, abort, finish),
        { headers }
      )
    }
    const value = buffered(input, evidence, await readJSON(response, 8388608))
    abort.signal.throwIfAborted()
    const cost = await finish('completed')
    headers.set('x-gateway-cost-micros', String(cost))
    return Response.json(value, { headers })
  } catch (e) {
    await finish(abort.signal.aborted ? 'cancelled' : 'failed')
    if (abort.signal.aborted) throw new GatewayTimeoutError()
    if (evidence.dispatched && !(e instanceof AccountingUnavailableError))
      throw new UpstreamError()
    throw e
  }
}
