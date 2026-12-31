import { pikkuServices } from '#pikku/setup'

import './device-event.wiring.js'

export const createSingletonServices = pikkuServices(async (_config, existingServices) => {
  const { logger, variables, secrets } = existingServices
  return { logger, variables, secrets }
})
