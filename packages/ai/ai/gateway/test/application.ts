import '../.pikku/pikku-bootstrap.gen.js'
import { compileAllSchemas } from '@pikku/core/schema'
import type { Gateway } from '@pikku/addon-ai/database'
import type { Resolve, Transport } from '../src/inference.js'
import { Config } from '../src/config.js'
import { createSingletonServices } from '../src/services.js'
export { inference, management } from '../src/server.js'

export async function createApplication(
  aiGateway: Gateway,
  resolveRoute: Resolve,
  transport?: Transport,
  hosts: string[] = []
) {
  const services = await createSingletonServices(
    {
      directory: '.',
      initialize: false,
      gateway: Config.parse({ installationId: 'test', writerId: 'test' }),
      webhook: { allowedHosts: hosts },
    },
    { aiGateway, resolveRoute, transport }
  )
  compileAllSchemas(services.logger)
  return services
}
