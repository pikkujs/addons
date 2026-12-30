/**
 * @module @pikku/addon-aws-s3/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-aws-s3/platform-services` and the app's
 * `content` is kept in S3. Without `S3_BUCKET` in the environment it returns
 * nothing, so the same build keeps the content it has.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import { ConsoleLogger } from '@pikku/core/services'
import { s3ContentConfigFromEnv } from './s3-content-env.js'
import { S3Content } from './services/s3-content.service.js'

export const createPlatformServices = pikkuPlatformServices(
  async (env, services) => {
    const config = s3ContentConfigFromEnv(env)
    if (!config) return {}
    return {
      content: new S3Content(config, services.logger ?? new ConsoleLogger()),
    }
  }
)
