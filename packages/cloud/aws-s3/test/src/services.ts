import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  ConsoleLogger,
  LocalVariablesService,
  LocalSecretService,
} from '@pikku/core/services'
import { LocalContent } from '@pikku/core/services/local-content'
import { pikkuServices } from '#pikku/setup'

import '../.pikku/pikku-bootstrap.gen.js'

const signingKey = 'test-signing-key'

export const createSingletonServices = pikkuServices(async (_config, existingServices) => {
  const logger = existingServices?.logger ?? new ConsoleLogger()
  const variables = existingServices?.variables ?? new LocalVariablesService(process.env)
  const secrets = existingServices?.secrets ?? new LocalSecretService(variables)
  const content = new LocalContent({
    localFileUploadPath: mkdtempSync(join(tmpdir(), 'aws-s3-test-')),
    uploadUrlPrefix: '/upload',
    assetUrlPrefix: '/assets',
  }, logger, signingKey)

  return { logger, variables, secrets, content }
})
