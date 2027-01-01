import { Redis } from 'ioredis'
import { RedisCacheService, RedisRateLimitService } from '@pikku/redis'
import { valkeyOptionsFromUrl } from './valkey-options.js'

export type ValkeyServices = {
  /** The one connection every service below shares. */
  valkey: Redis
  /** Pikku's `RedisCacheService` on it: `pikku:cache:<key>` in the URL's database. */
  cache: RedisCacheService
  /** Pikku's `RedisRateLimitService` on it, so every process of the app counts together. */
  rateLimitService: RedisRateLimitService
}

/**
 * Connects to the URL's server and database and builds the services on that connection. Waits for the connection, up
 * to `waitMs`, so a wrong address or login is said at start rather than at the first request; a server that is down
 * then still leaves the app starting, and its cache calls fail, and calls with a rate limit are
 * refused, until it is back.
 */
export const createValkeyServices = async (url: string, { waitMs = 2000 }: { waitMs?: number } = {}): Promise<ValkeyServices> => {
  const valkey = new Redis(valkeyOptionsFromUrl(url))
  let said = false
  valkey.on('error', (error: Error) => {
    if (said) return
    said = true
    console.warn(`[valkey] not answering: ${error.message}`)
  })
  valkey.on('ready', () => {
    said = false
  })
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      valkey.off('ready', done)
      valkey.off('error', done)
      resolve()
    }
    const timer = setTimeout(done, waitMs)
    valkey.once('ready', done)
    valkey.once('error', done)
  })
  return { valkey, cache: new RedisCacheService(valkey), rateLimitService: new RedisRateLimitService(valkey) }
}

/** Closes the connection; what the app was doing with it finishes first. */
export const stopValkeyServices = async (services: Pick<ValkeyServices, 'valkey'> | undefined) => {
  await services?.valkey.quit().catch(() => services.valkey.disconnect())
}
