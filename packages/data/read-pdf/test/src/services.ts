import { pikkuServices } from '#pikku/setup'
import {
  ConsoleLogger,
  LocalVariablesService,
  LocalSecretService,
} from '@pikku/core/services'
import { LocalContent } from '@pikku/core/services/local-content'

import '../.pikku/pikku-bootstrap.gen.js'

const signingKey = 'test-signing-key'

export const createSingletonServices = pikkuServices(async (_config, existingServices) => {
  const variables = existingServices?.variables ?? new LocalVariablesService(process.env)
  const secrets = existingServices?.secrets ?? new LocalSecretService(variables)
  const logger = existingServices?.logger ?? new ConsoleLogger()

  const content = new LocalContent({
    localFileUploadPath: new URL('../fixtures', import.meta.url).pathname,
    uploadUrlPrefix: '/upload',
    assetUrlPrefix: '/assets',
  }, logger, signingKey)

  return {
    logger,
    variables,
    secrets,
    content,
  }
})
