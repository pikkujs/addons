import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import {
  ConsoleLogger,
  LocalVariablesService,
  LocalSecretService,
} from '@pikku/core/services'

export const createPlatformServices = pikkuPlatformServices((env) => {
  const variables = new LocalVariablesService(env)
  return {
    logger: new ConsoleLogger(),
    variables,
    secrets: new LocalSecretService(variables),
  }
})
