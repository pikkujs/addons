import { pikkuAddonServices } from '#pikku/addon/setup'

/** Inherit the host authority. The addon must never open a second connection. */
export const createSingletonServices = pikkuAddonServices(
  async (_config, services) => {
    if (!services.aiGateway)
      throw new Error('Provide aiGateway from the host database')
    return {
      aiGateway: services.aiGateway,
      scopeService: services.scopeService,
    }
  }
)
