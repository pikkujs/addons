// @ts-check
/**
 * Node host for the generated test application. Only this process driver needs
 * ecosystem runner APIs. Applications use the generated RPC and wiring types.
 */
import './.pikku/pikku-bootstrap.gen.js'
import { rpcService } from '@pikku/core/rpc'
import { stopSingletonServices } from '@pikku/core/utils'
import { runMCPTool, getMCPToolsMeta } from '@pikku/core/mcp'
import { runCLICommand } from '@pikku/core/cli'
import {
  fetch as pikkuFetch,
  PikkuFetchHTTPRequest,
  PikkuFetchHTTPResponse,
} from '@pikku/core/http'
import { createConfig, createSingletonServices } from './src/services.js'

/**
 * @param {import('node:test').TestContext} test
 * @param {import('@pikku/addon-ai/database').Gateway} aiGateway
 */
export async function startHost(test, aiGateway) {
  const services = await createSingletonServices(await createConfig(), {
    aiGateway,
  })
  test.after(() => stopSingletonServices())
  return {
    /** @param {import('@pikku/addon-ai/database').GatewaySession} [session] */
    rpc: (session) => rpcService.getContextRPCService(services, { session }),
    fetch: pikkuFetch,
    /** @param {Request} request */
    http: (request) => ({
      request: new PikkuFetchHTTPRequest(request),
      response: new PikkuFetchHTTPResponse(),
    }),
    tools: getMCPToolsMeta, tool: runMCPTool,
    /** @param {Omit<Parameters<typeof runCLICommand>[0],'singletonServices'>} options */
    cli: (options) =>
      runCLICommand({ ...options, singletonServices: services }),
  }
}
