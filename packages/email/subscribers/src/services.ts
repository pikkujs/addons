import { pikkuAddonServices } from '#pikku/addon/setup'
import { UnsubscribeLinks } from './lib/unsubscribe-token.js'

/**
 * The database, the email service and the templates are the application's, so
 * they are forwarded. The link signer is the one thing that reads the secret.
 */
export const createSingletonServices = pikkuAddonServices(async (_config, existingServices) => ({
  ...existingServices,
  subscribersLinks: new UnsubscribeLinks(existingServices.secrets),
}))
