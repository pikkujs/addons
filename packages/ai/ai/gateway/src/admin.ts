import { PikkuFetchHTTPRequest, PikkuFetchHTTPResponse } from '@pikku/core/http'
import '../.pikku/pikku-bootstrap.gen.js'
import { rpcService } from '@pikku/core/rpc'
import { z } from 'zod'
import {
  deny,
  type Gateway,
  type GatewaySession,
} from '@pikku/addon-ai/database'
import type { RPCMap } from '@pikku/addon-ai/.pikku/rpc/pikku-rpc-wirings-map.internal.gen.js'
import { createConfig, createSingletonServices } from './services.js'
import { failure, readJSON, token } from './http.js'

const remote = [
  'getBudgetStatus',
  'listModels',
  'getModelCapabilities',
  'estimateCost',
  'getUsageSummary',
] as const satisfies readonly (keyof RPCMap)[]
const local = z.enum([
  ...remote,
  'listKeys',
  'getKey',
  'createKey',
  'rotateKey',
  'revokeKey',
  'updateKey',
  'listBudgets',
  'getBudget',
  'createBudget',
  'updateBudget',
  'retireBudget',
  'applyPolicy',
  'listRoutes',
  'putRoute',
  'disableRoute',
  'getRoute',
  'getPrice',
  'listPriceVersions',
  'importPrices',
  'activatePrices',
  'putWebhook',
  'disableWebhook',
  'listDeliveries',
  'replayDelivery',
  'listUsageEvents',
  'getUsageEvent',
  'listUnresolvedAttempts',
  'reconcileAttempt',
] as const satisfies readonly (keyof RPCMap)[])
export async function management(gateway: Gateway, hosts: string[] = []) {
  const services = await createSingletonServices(
    { ...(await createConfig()), webhook: { allowedHosts: hosts } },
    { aiGateway: gateway }
  )
  function invoke(session: GatewaySession, name: string, data: unknown) {
    const operation = local.parse(name)
    return rpcService
      .getContextRPCService(services, { session })
      .invoke('ai:' + operation, data)
  }
  async function handle(req: Request) {
    const headers = new Headers({
      'cache-control': 'no-store',
      'x-request-id': crypto.randomUUID(),
    })
    try {
      if (req.method !== 'POST') deny('not_found')
      const session = await gateway.authenticate(token(req))
      // Provisioning credentials stay on the operator's machine. A remote
      // observer needs its own tenant grant and the operation's scope.
      if (!gateway.isAdministrator(session) || gateway.isProvisioner(session))
        deny('forbidden')
      const { pathname } = new URL(req.url)
      const { rpcName, data } = z
        .strictObject({ rpcName: z.string(), data: z.unknown() })
        .parse(await readJSON(req))
      if (pathname !== '/rpc/' + encodeURIComponent(rpcName)) deny('not_found')
      const name = rpcName.replace(/@v1$/, '')
      if (!remote.some((op) => op === name)) deny('forbidden')
      const request = new PikkuFetchHTTPRequest(
        new Request(req.url, { headers: { 'x-pikku-remote-contract': '1' } })
      )
      const rpc = rpcService.getContextRPCService(services, {
        session,
        http: { request, response: new PikkuFetchHTTPResponse() },
      })
      return Response.json(await rpc.exposed('ai:' + name, data), { headers })
    } catch (e) {
      return failure(e, headers)
    }
  }
  return { handle, invoke, services }
}
