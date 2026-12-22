import {
  ForbiddenError,
  MissingScopeError,
  BadRequestError,
} from '@pikku/core/errors'
import { translate } from './translate.js'
import { z } from 'zod'
import { type Evidence, type ModelRoute, CostError } from '@pikku/addon-ai'
import {
  GatewayError,
  deny,
  type Gateway,
  type GatewayAccount,
} from '@pikku/addon-ai/database'
import {
  buffered,
  check,
  parseInput,
  UpstreamError,
  type Endpoint,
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

const codes: Record<string, [number, string]> = {
  unauthorized: [401, 'invalid_key'],
  forbidden: [403, 'scope_denied'],
  not_found: [404, 'resource_not_found'],
  budget_exhausted: [402, 'budget_exhausted'],
  policy_suspended: [403, 'model_denied'],
  model_denied: [403, 'model_denied'],
  invalid_request: [400, 'invalid_request'],
  unsupported_capability: [400, 'unsupported_capability'],
  price_unavailable: [503, 'price_unavailable'],
  concurrency_exceeded: [429, 'concurrency_limit'],
  version_conflict: [409, 'revision_conflict'],
  idempotency_conflict: [409, 'idempotency_conflict'],
  attempt_fenced: [409, 'attempt_fenced'],
  upstream_timeout: [504, 'upstream_timeout'],
  provider_error: [502, 'provider_error'],
}
export function failure(e: unknown, headers: Headers) {
  const key =
    e instanceof ForbiddenError || e instanceof MissingScopeError
      ? 'forbidden'
      : e instanceof BadRequestError ||
          e instanceof z.ZodError ||
          e instanceof SyntaxError
        ? 'invalid_request'
        : e instanceof GatewayError || e instanceof CostError
          ? e.code
          : e instanceof UpstreamError
            ? 'provider_error'
            : e instanceof DOMException && e.name === 'TimeoutError'
              ? 'upstream_timeout'
              : 'unavailable'
  const [status, code] = codes[key] ?? [503, 'accounting_unavailable']
  const message =
    status === 402
      ? 'The spending limit for this model has been reached.'
      : 'Gateway request failed'
  return Response.json(
    {
      error: {
        code,
        type: status === 402 ? 'budget_error' : 'gateway_error',
        message,
        param: status === 402 ? 'model' : null,
      },
    },
    { status, headers }
  )
}
export function token(req: Request) {
  const value = req.headers.get('authorization')
  if (!value?.startsWith('Bearer ')) deny('unauthorized')
  return value.slice(7)
}
export async function readJSON(req: Request | Response, max = 1048576) {
  if (
    !req.body ||
    req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json'
  )
    deny('invalid_request')
  const reader = req.body.getReader(),
    decoder = new TextDecoder('utf-8', { fatal: true })
  let data = '',
    size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > max) deny('invalid_request')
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
async function invoke(
  req: Request,
  headers: Headers,
  account: GatewayAccount,
  endpoint: Endpoint,
  resolve: Resolve,
  transport: Transport
) {
  const input = parseInput(endpoint, await readJSON(req))
  const idempotencyKey = req.headers.get('idempotency-key') ?? undefined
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
      req.signal.removeEventListener('abort', cancel)
      settlement = account
        .commit(attempt, { ...evidence, outcome })
        .then((decision) => {
          if (outcome === 'completed' && decision.status !== 'settled')
            deny('unavailable')
          return decision.providerCostMicros ?? 0
        })
    }
    return settlement
  }
  req.signal.addEventListener('abort', cancel, { once: true })
  try {
    const binding = resolve(account.session.ai.tenantId, route, endpoint)
    if (!binding || route.mode === 'subscription')
      throw new CostError('model_denied', 'No binding')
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
    req.signal.throwIfAborted()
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
    if (abort.signal.aborted) throw abort.signal.reason
    if (
      evidence.dispatched &&
      !(e instanceof GatewayError && e.code === 'unavailable')
    )
      throw new UpstreamError()
    throw e
  }
}
export function inference(
  gateway: Gateway,
  resolve: Resolve,
  transport: Transport = (req) => fetch(req)
) {
  return async (req: Request) => {
    const headers = new Headers({
      'cache-control': 'no-store',
      'x-request-id': crypto.randomUUID(),
    })
    try {
      const account = await gateway.connect(token(req))
      if (gateway.isAdministrator(account.session)) deny('forbidden')
      const { pathname, searchParams } = new URL(req.url)
      const model = searchParams.get('model') ?? ''
      if (req.method === 'GET') {
        if (pathname === '/v1/models') {
          const page = await account.listModels({
            limit: 100,
            after: searchParams.get('after') ?? undefined,
          })
          return Response.json(
            {
              object: 'list',
              data: page.items.map(({ id }) => ({
                id,
                object: 'model',
                created: 0,
                owned_by: 'gateway',
              })),
              next: page.next,
            },
            { headers }
          )
        }
        if (pathname === '/v1/budget-status')
          return Response.json(await account.getBudgetStatus({ model }), {
            headers,
          })
        if (pathname.startsWith('/v1/model-capabilities/'))
          return Response.json(
            await account.getModelCapabilities({
              model: decodeURIComponent(pathname.slice(23)),
            }),
            { headers }
          )
      }
      if (req.method === 'POST') {
        if (pathname === '/v1/cost-estimates')
          return Response.json(
            await account.estimateCost(
              (await readJSON(req)) as Parameters<
                typeof account.estimateCost
              >[0]
            ),
            { headers }
          )
        if (
          pathname === '/v1/chat/completions' ||
          pathname === '/v1/responses'
        ) {
          if (searchParams.size) deny('invalid_request')
          return await invoke(
            req,
            headers,
            account,
            pathname.endsWith('responses') ? 'responses' : 'chat',
            resolve,
            transport
          )
        }
      }
      deny('not_found')
    } catch (e) {
      return failure(e, headers)
    }
  }
}
