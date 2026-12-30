/**
 * @module @pikku/addon-mandrill/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-mandrill/platform-services` and the app's
 * `messaging.email` sends through Mandrill. Without `MANDRILL_API_KEY` in the environment it
 * returns nothing, so the same build keeps the email service it has.
 *
 * `EMAIL_FROM` is the sender of an email that names none.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import { MandrillService } from './mandrill-api.service.js'

export const createPlatformServices = pikkuPlatformServices<CoreSingletonServices>(
  async (env, { messaging }) => {
    if (!env.MANDRILL_API_KEY) return {}
    const email = new MandrillService(env.MANDRILL_API_KEY, env.EMAIL_FROM || undefined)
    return { messaging: { ...messaging, email } }
  }
)
