/**
 * @module @pikku/addon-valkey/platform-services
 *
 * A host platform services module: a host names it with `pikku dev --platform-services @pikku/addon-valkey/platform-services`
 * (or `--platformServices` on `pikku ci` / `pikku deploy plan`), and an app with no cache code of its own gets its
 * `cache` on Valkey. With `VALKEY_URL` in the environment it returns `cache` (Pikku's `RedisCacheService`) and the
 * connection; without it it returns nothing, so the same build keeps the cache it has and runs anywhere.
 */
import { pikkuPlatformServices, pikkuServerLifecycle } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import type { Redis } from 'ioredis'
import { valkeyUrlFromEnv } from './valkey-options.js'
import { createValkeyServices, stopValkeyServices } from './valkey-services.js'

type ValkeyHostServices = CoreSingletonServices & { valkey?: Redis }

export const createPlatformServices = pikkuPlatformServices<ValkeyHostServices>(async (env) => {
  const url = valkeyUrlFromEnv(env)
  if (!url) return {}
  const { valkey, cache } = await createValkeyServices(url)
  return { valkey, cache } as Partial<ValkeyHostServices>
})

/** Closes the connection after the app's own services have stopped. Does nothing when there was no `VALKEY_URL`. */
export const serverLifecycle = pikkuServerLifecycle<ValkeyHostServices>({
  afterStop: async ({ valkey }) => {
    await stopValkeyServices(valkey ? { valkey } : undefined)
  },
})
