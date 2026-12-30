/**
 * @module @pikku/addon-sendgrid/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-sendgrid/platform-services` and the app's
 * `messaging.email` sends through SendGrid. Without `SENDGRID_API_KEY` in the environment it
 * returns nothing, so the same build keeps the email service it has.
 *
 * `EMAIL_FROM` is the sender of an email that names none.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import { SendgridService } from './sendgrid-api.service.js'

export const createPlatformServices = pikkuPlatformServices<CoreSingletonServices>(
  async (env, { messaging }) => {
    if (!env.SENDGRID_API_KEY) return {}
    const email = new SendgridService(env.SENDGRID_API_KEY, env.EMAIL_FROM || undefined)
    return { messaging: { ...messaging, email } }
  }
)
