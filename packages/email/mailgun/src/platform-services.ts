/**
 * @module @pikku/addon-mailgun/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-mailgun/platform-services` and the app's
 * `messaging.email` sends through Mailgun. Without `MAILGUN_API_KEY` in the environment it
 * returns nothing, so the same build keeps the email service it has.
 *
 * `EMAIL_FROM` is the sender of an email that names none.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import { MailgunService } from './mailgun-api.service.js'
import { mailgunSecretsSchema } from './mailgun.secret.js'

const DEFAULT_API_DOMAIN = 'api.mailgun.net'

export const createPlatformServices = pikkuPlatformServices<CoreSingletonServices>(
  async (env, { messaging }) => {
    if (!env.MAILGUN_API_KEY) return {}
    if (!env.MAILGUN_DOMAIN) {
      throw new Error('MAILGUN_API_KEY is set without MAILGUN_DOMAIN')
    }
    const apiDomain = mailgunSecretsSchema.shape.apiDomain.safeParse(
      env.MAILGUN_API_DOMAIN || DEFAULT_API_DOMAIN
    )
    if (!apiDomain.success) {
      throw new Error(
        'MAILGUN_API_DOMAIN must be api.mailgun.net or api.eu.mailgun.net'
      )
    }
    const email = new MailgunService(
      {
        apiKey: env.MAILGUN_API_KEY,
        apiDomain: apiDomain.data,
        emailDomain: env.MAILGUN_DOMAIN,
      },
      env.EMAIL_FROM || undefined
    )
    return { messaging: { ...messaging, email } }
  }
)
