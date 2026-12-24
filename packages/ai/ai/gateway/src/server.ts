import type { Config } from './config.js'
import { fetchData, PikkuFetchHTTPResponse } from '@pikku/core/http'
import { GatewayRequest } from './request.js'
import { openAIError } from './openai-error.js'

export async function inference(request: Request) {
  const response = new PikkuFetchHTTPResponse()
  response
    .header('cache-control', 'no-store')
    .header('x-request-id', crypto.randomUUID())
  try {
    await fetchData(new GatewayRequest(request, 'inference'), response, {
      exposeErrors: false,
      bubbleErrors: true,
      coerceDataFromSchema: false,
    })
  } catch (error) {
    // Pikku has already chosen the status and headers. Only change the wire format.
    response.json(openAIError(error, response.statusCode))
  }
  return response.toResponse()
}

export async function management(request: Request) {
  const response = new PikkuFetchHTTPResponse()
  response
    .header('cache-control', 'no-store')
    .header('x-request-id', crypto.randomUUID())
  const headers = new Headers(request.headers)
  headers.set('x-pikku-remote-contract', '1')
  await fetchData(
    new GatewayRequest(new Request(request, { headers }), 'management'),
    response,
    {
      exposeErrors: false,
      coerceDataFromSchema: false,
    }
  )
  return response.toResponse()
}

export async function serve(config: Config) {
  const { port, adminPort } = config
  const hostname = '127.0.0.1'
  const common = {
    hostname,
    maxRequestBodySize: 1048576,
    idleTimeout: 120 as const,
    development: false,
    error: () => new Response(null, { status: 500 }),
  }
  const control = adminPort
    ? Bun.serve({ ...common, port: adminPort, fetch: management })
    : undefined
  try {
    const host = Bun.serve({
      ...common,
      hostname: config.listen,
      port,
      fetch: inference,
    })
    try {
      console.log('Gateway ready on ' + host.url)
      await new Promise<void>((resolve) => {
        process.once('SIGINT', () => resolve())
        process.once('SIGTERM', () => resolve())
      })
    } finally {
      await host.stop(false)
    }
  } finally {
    await control?.stop(false)
  }
}
