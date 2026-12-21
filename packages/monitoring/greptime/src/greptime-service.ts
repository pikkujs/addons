import {
  GreptimeTelemetryStore,
  checkTimeoutMs,
  isLoopbackHost,
  parseGreptimeUrl,
  type GreptimeStoreOptions,
} from './greptime-store.js'
import { databaseName } from './greptime-sql.js'
import { startRetentionJob } from './retention.js'

type Env = Record<string, string | undefined>

const required = (env: Env, name: string, why: string): string => {
  const value = env[name]
  if (!value) {
    throw new Error(
      `The greptime telemetry store needs ${name} (${why}). It never falls back to the in-memory telemetry store: set ${name}.`
    )
  }
  return value
}

/**
 * Everything the store needs from the environment. The connection is
 * fail-closed: a database that is not on this machine must be reached with
 * credentials, and a half-set pair is refused rather than ignored.
 */
export const greptimeOptionsFromEnv = (env: Env): GreptimeStoreOptions => {
  const url = required(env, 'PIKKU_GREPTIME_URL', 'the GreptimeDB HTTP address')
  let host: string
  try {
    // Its errors never contain the value: it may carry a password.
    host = parseGreptimeUrl(url).hostname
  } catch (error) {
    throw new Error(
      `PIKKU_GREPTIME_URL is not usable: ${(error as Error).message}`
    )
  }
  const username = env.PIKKU_GREPTIME_USER || undefined
  const password = env.PIKKU_GREPTIME_PASSWORD || undefined
  if (Boolean(username) !== Boolean(password)) {
    throw new Error(
      'Set both PIKKU_GREPTIME_USER and PIKKU_GREPTIME_PASSWORD, or neither.'
    )
  }
  if (!username && !isLoopbackHost(host)) {
    throw new Error(
      `PIKKU_GREPTIME_URL points at ${host}, which is not this machine, so PIKKU_GREPTIME_USER and PIKKU_GREPTIME_PASSWORD are required.`
    )
  }
  const timeout = env.PIKKU_GREPTIME_TIMEOUT_MS
  let timeoutMs: number | undefined
  if (timeout) {
    try {
      if (!/^\d{1,9}$/.test(timeout)) throw new TypeError('not a number')
      timeoutMs = checkTimeoutMs(Number(timeout))
    } catch {
      throw new Error(
        `PIKKU_GREPTIME_TIMEOUT_MS '${timeout.slice(0, 20)}' must be a whole number of milliseconds from 1 to 120000`
      )
    }
  }
  const database = env.PIKKU_GREPTIME_DB || 'pikku'
  try {
    databaseName(database)
  } catch (error) {
    throw new Error(`PIKKU_GREPTIME_DB: ${(error as Error).message}`)
  }
  return {
    url,
    database,
    username,
    password,
    timeoutMs,
    ttl: env.PIKKU_GREPTIME_TTL || undefined,
  }
}

/** Opt in: Studio schedules retention itself, so an app runs the job only when told how many days to keep. */
export const greptimeRetentionFromEnv = (env: Env) => {
  const days = env.PIKKU_GREPTIME_RETENTION_DAYS
  if (!days) return undefined
  const keep = Number(days)
  if (!Number.isSafeInteger(keep) || keep < 1) {
    throw new Error(
      `PIKKU_GREPTIME_RETENTION_DAYS '${days}' is not a whole number of days`
    )
  }
  const cap = env.PIKKU_GREPTIME_MAX_MB
  if (cap && !(Number(cap) > 0)) {
    throw new Error(`PIKKU_GREPTIME_MAX_MB '${cap}' is not a number of MiB`)
  }
  return { days: keep, maxMb: cap ? Number(cap) : undefined }
}

type RetentionSettings = { days: number; maxMb?: number }
type Warn = { warn(message: string): void }

/**
 * A `GreptimeTelemetryStore` that owns its retention job. Build it in
 * `pikkuServices`, call `start` from `pikkuServerLifecycle`, and let
 * `stopSingletonServices` call `stop`.
 */
export class GreptimeTelemetryService extends GreptimeTelemetryStore {
  private stopRetention?: () => void

  constructor(
    options: GreptimeStoreOptions,
    private readonly retention?: RetentionSettings
  ) {
    super(options)
  }

  /** Checks the server answers and creates the database, so a bad address fails the start, not the first request. */
  async start(logger?: Warn): Promise<void> {
    await this.ping()
    await this.ensureDatabase()
    if (this.retention && !this.stopRetention) {
      this.stopRetention = startRetentionJob(this, {
        ...this.retention,
        warn: (message) => logger?.warn(message),
      })
    }
  }

  async stop(): Promise<void> {
    this.stopRetention?.()
    this.stopRetention = undefined
    await this.close()
  }
}

/** Builds the store from the environment without touching the network. Throws when it is not configured. */
export const createGreptimeTelemetry = (env: Env): GreptimeTelemetryService =>
  new GreptimeTelemetryService(
    greptimeOptionsFromEnv(env),
    greptimeRetentionFromEnv(env)
  )

/** Startup work for `pikkuServerLifecycle`'s `beforeStart`. */
export const startGreptimeTelemetry = (
  store: GreptimeTelemetryService,
  logger?: Warn
): Promise<void> => store.start(logger)
