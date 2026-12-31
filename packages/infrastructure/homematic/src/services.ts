import { homematicSchema, type HomematicConfig } from './homematic.variable.js'
import { HomematicService } from './homematic.service.js'
import type { HomematicLogin } from './homematic.secret.js'
import { pikkuAddonServices } from '#pikku/addon/setup'

export const createSingletonServices = pikkuAddonServices(async (_config, { variables, secrets, logger }) => {
  const config = homematicSchema.parse(await variables.get<HomematicConfig>('HOMEMATIC'))
  const login = (await secrets.getSecret<HomematicLogin>('HOMEMATIC_LOGIN'))?.reveal()
  return { homematic: new HomematicService(config, login, logger) }
})
