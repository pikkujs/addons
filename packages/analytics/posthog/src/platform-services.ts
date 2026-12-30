/**
 * @module @pikku/addon-posthog/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-posthog/platform-services` and the app
 * reads its feature flags from PostHog. Without `POSTHOG_PERSONAL_API_KEY` in
 * the environment it returns nothing, so the same build keeps the flags it has.
 *
 * Analytics are not set up here: a sink needs the app's own list of events.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import { createPostHog } from './create-posthog.js'

export const createPlatformServices = pikkuPlatformServices<CoreSingletonServices>(async (env) => {
  if (!env.POSTHOG_PERSONAL_API_KEY) return {}
  if (!env.POSTHOG_PROJECT_API_KEY) {
    throw new Error(
      'POSTHOG_PERSONAL_API_KEY is set without POSTHOG_PROJECT_API_KEY'
    )
  }
  const { featureFlags } = createPostHog({
    apiKey: env.POSTHOG_PERSONAL_API_KEY,
    projectApiKey: env.POSTHOG_PROJECT_API_KEY,
    host: env.POSTHOG_HOST || undefined,
  })
  return { featureFlags }
})
