/**
 * @module @pikku/addon-email-send/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-email-send/platform-services` and the app's
 * `messaging.email` sends through an SMTP server. Without `SMTP_HOST` in the environment it
 * returns nothing, so the same build keeps the email service it has.
 *
 * `EMAIL_FROM` is the sender of an email that names none.
 */
import { pikkuPlatformServices, pikkuServerLifecycle } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import { createTransport, type Transporter } from 'nodemailer'
import { SmtpEmailService } from './email-send-email.service.js'

type SmtpHostServices = CoreSingletonServices & { emailTransport?: Transporter }

export const createPlatformServices = pikkuPlatformServices<SmtpHostServices>(
  async (env, { messaging }) => {
    if (!env.SMTP_HOST) return {}
    const port = Number(env.SMTP_PORT || 587)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('SMTP_PORT must be a port number')
    }
    if (!env.SMTP_USER !== !env.SMTP_PASSWORD) {
      throw new Error('SMTP_USER and SMTP_PASSWORD are needed together')
    }
    const emailTransport = createTransport({
      host: env.SMTP_HOST,
      port,
      // Port 465 speaks TLS from the start; the others switch to it.
      secure: port === 465,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
        : undefined,
    })
    const email = new SmtpEmailService(
      emailTransport,
      env.EMAIL_FROM || undefined
    )
    return { emailTransport, messaging: { ...messaging, email } }
  }
)

/** Closes the connections after the app's own services have stopped. */
export const serverLifecycle = pikkuServerLifecycle<SmtpHostServices>({
  afterStop: async ({ emailTransport }) => {
    emailTransport?.close()
  },
})
