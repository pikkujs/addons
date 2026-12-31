import { pikkuAddonServices } from '#pikku/addon/setup'
import { ZigbeeService } from './zigbee.service.js'
import { zigbeeSchema, type ZigbeeConfig } from './zigbee.variable.js'

export const createSingletonServices = pikkuAddonServices(async (_config, { variables, logger }) => {
  const config = zigbeeSchema.parse(await variables.get<ZigbeeConfig>('ZIGBEE'))
  return { zigbee: new ZigbeeService(config, logger) }
})
