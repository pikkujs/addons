import { ForbiddenError } from '#pikku/error'
import type { PikkuWire } from '@pikku/core/types'
import { rpcService } from '@pikku/core/rpc'
import { owner } from './admin.js'
import { GatewayRequest } from './request.js'
import { invoke } from './inference.js'
import { join } from 'node:path'
import { LogLevel } from '@pikku/core/services'
import { pikkuServices, pikkuWireServices } from '#pikku/setup'
import { bindings, required } from './config.js'
import { openStore } from './store.js'

export const createSingletonServices = pikkuServices(
  async (config, existing) => {
    existing.logger.setLevel(LogLevel.warn)
    const { directory, gateway, initialize } = config
    const { installationId, writerId, postgresEnv, webhooks } = gateway
    const resolveRoute = existing.resolveRoute ?? bindings(gateway)
    const transport =
      existing.transport ?? ((request: Request) => fetch(request))
    if (existing.aiGateway)
      return { config, resolveRoute, transport, aiGateway: existing.aiGateway }

    const store = await openStore({
      initialize,
      installationId,
      writerId,
      hooks: webhooks,
      routeAvailable: (tenant, route) =>
        !!resolveRoute(
          tenant,
          route,
          route.capabilities.includes('chat') ? 'chat' : 'responses'
        ),
      ...(postgresEnv
        ? { postgresURL: required(postgresEnv) }
        : { filename: join(directory, 'gateway.db') }),
    })
    return {
      config,
      resolveRoute,
      transport,
      aiGateway: store.gateway,
      closeStore: () => store.db.destroy(),
    }
  }
)
export const createWireServices = pikkuWireServices(
  async (services, { http, session, cli }: PikkuWire) => ({
    infer(input) {
      const request = http?.request
      if (
        !(request instanceof GatewayRequest) ||
        request.listener !== 'inference'
      )
        throw new ForbiddenError()
      return invoke(input, {
        signal: request.signal,
        idempotencyKey: request.header('idempotency-key') ?? undefined,
        account: services.aiGateway.forSession(session),
        resolveRoute: services.resolveRoute,
        transport: services.transport,
      })
    },
    async invokeAsOwner(tenant, operation, data) {
      if (!cli) throw new ForbiddenError()
      const { account } = await owner(
        services.aiGateway,
        services.config.directory,
        tenant
      )
      return rpcService
        .getContextRPCService(services, { session: account.session })
        .invoke('ai:' + operation, data)
    },
  })
)
