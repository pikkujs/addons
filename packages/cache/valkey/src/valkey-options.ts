import type { RedisOptions } from 'ioredis'

type Env = Record<string, string | undefined>

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1', '[::1]'])

export const isLoopbackHost = (host: string) => LOOPBACK.has(host)

/**
 * The connection options a Valkey URL names: `redis://user:password@host:port/<db>`, or `rediss://` for TLS
 * (`valkey://` and `valkeys://` are taken as the same). The database number in the path is the app's whole keyspace:
 * a host that gives each stage its own database and a user locked to it (Valkey 8.1+ `db=<n>`) isolates the stages
 * with nothing else to configure.
 *
 * Fail closed: a host that is not this machine needs a password and TLS, a database that is not a whole number is
 * refused, and no error contains the URL (it carries the password).
 */
export const valkeyOptionsFromUrl = (url: string): RedisOptions => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('VALKEY_URL is not a URL')
  }
  const scheme = parsed.protocol.replace(/:$/, '')
  const tls = scheme === 'rediss' || scheme === 'valkeys'
  if (!tls && scheme !== 'redis' && scheme !== 'valkey') {
    throw new Error(`VALKEY_URL must start with redis://, rediss://, valkey:// or valkeys://, not ${scheme}://`)
  }
  if (parsed.search) throw new Error('VALKEY_URL takes no query: the database in its path is the only scope')
  const host = parsed.hostname.replace(/^\[|\]$/g, '')
  if (!host) throw new Error('VALKEY_URL has no host')
  const password = parsed.password ? decodeURIComponent(parsed.password) : undefined
  const username = parsed.username ? decodeURIComponent(parsed.username) : undefined
  if (!isLoopbackHost(host) && (!password || !tls)) {
    throw new Error(`VALKEY_URL points at ${host}, which is not this machine, so it needs a password and rediss:// (TLS)`)
  }
  const path = parsed.pathname.replace(/^\//, '')
  if (path && !/^\d{1,5}$/.test(path)) throw new Error('VALKEY_URL names its database as a whole number: redis://host:port/<db>')
  return {
    host,
    port: parsed.port ? Number(parsed.port) : 6379,
    username,
    password,
    db: path ? Number(path) : 0,
    tls: tls ? {} : undefined,
    // The ready check asks INFO, which a user locked to one database is not given (it counts every database's keys).
    enableReadyCheck: false,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
  }
}

/** `VALKEY_URL` from the environment, or undefined when it is not set. */
export const valkeyUrlFromEnv = (env: Env): string | undefined => env.VALKEY_URL || undefined
