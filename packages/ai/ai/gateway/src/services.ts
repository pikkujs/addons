import { pikkuConfig, pikkuServices, pikkuWireServices } from '#pikku/setup'
export const createConfig = pikkuConfig(async () => ({}))
export const createSingletonServices = pikkuServices(
  async (config, services) => ({
    config,
    aiGateway: services.aiGateway!,
    logger: services.logger,
    variables: services.variables,
    secrets: services.secrets,
    schema: services.schema,
  })
)
export const createWireServices = pikkuWireServices(async () => ({}))
