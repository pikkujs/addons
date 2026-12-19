import {
  pikkuConfig,
  pikkuServerLifecycle,
  pikkuServices,
  pikkuWireServices,
} from '#pikku/setup'
import {
  createGreptimeTelemetry,
  startGreptimeTelemetry,
} from '@pikku/addon-greptime/store'
import type { RequiredSingletonServices } from '#pikku/pikku-services.gen.js'

export const createConfig = pikkuConfig(async () => {
  return {}
})

export const createSingletonServices = pikkuServices(
  async (config, existingServices): Promise<RequiredSingletonServices> => {
    const telemetryStore = createGreptimeTelemetry(process.env)

    return {
      config,
      secrets: existingServices?.secrets,
      logger: existingServices?.logger,
      variables: existingServices?.variables,
      schema: existingServices?.schema,
      telemetryStore,
    } as unknown as RequiredSingletonServices
  }
)

export const createServerLifecycle = pikkuServerLifecycle({
  beforeStart: async (services) => {
    await startGreptimeTelemetry(
      (services as any).telemetryStore,
      services.logger
    )
  },
})

export const createWireServices = pikkuWireServices(async () => {
  return {}
})
