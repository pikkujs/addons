/**
 * @module @pikku/addon-unleash/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-unleash/platform-services` and the app
 * reads its feature flags from Unleash. Without `UNLEASH_URL` in the
 * environment it returns nothing, so the same build keeps the flags it has.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import { createUnleash } from './create-unleash.js'

export const createPlatformServices = pikkuPlatformServices<CoreSingletonServices>(async (env) => {
  if (!env.UNLEASH_URL) return {}
  if (!env.UNLEASH_TOKEN) {
    throw new Error('UNLEASH_URL is set without UNLEASH_TOKEN')
  }
  const { featureFlags } = createUnleash({
    url: env.UNLEASH_URL,
    token: env.UNLEASH_TOKEN,
    appName: env.UNLEASH_APP_NAME || undefined,
  })
  return { featureFlags }
})
