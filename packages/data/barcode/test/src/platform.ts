import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import {
  ConsoleLogger,
  LocalVariablesService,
  LocalSecretService,
} from '@pikku/core/services'
import { LocalContent } from '@pikku/core/services/local-content'

export const createPlatformServices = pikkuPlatformServices((env) => {
  const variables = new LocalVariablesService(env)
  const logger = new ConsoleLogger()
  const content = new LocalContent(
    {
      localFileUploadPath: new URL('../fixtures', import.meta.url).pathname,
      uploadUrlPrefix: '/upload',
      assetUrlPrefix: '/assets',
    },
    logger,
    'harness-signing-key'
  )
  return {
    logger,
    variables,
    secrets: new LocalSecretService(variables),
    content,
  }
})
