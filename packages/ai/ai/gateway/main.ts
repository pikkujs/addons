import './.pikku/pikku-bootstrap.gen.js'
import { CLIError, executeCLI } from '@pikku/core/cli'
import { compileAllSchemas } from '@pikku/core/schema'
import { createConfig } from './src/config.js'
import { createSingletonServices, createWireServices } from './src/services.js'

let closeStore: (() => Promise<void>) | undefined
try {
  await executeCLI({
    programName: 'pikku-gateway',
    args: process.argv.slice(2),
    createConfig,
    createSingletonServices: async (config) => {
      const services = await createSingletonServices(config)
      closeStore = services.closeStore
      compileAllSchemas(services.logger)
      return services
    },
    createWireServices,
  })
} catch (error) {
  if (!(error instanceof CLIError)) throw error
  process.exitCode = error.exitCode
} finally {
  await closeStore?.()
}
