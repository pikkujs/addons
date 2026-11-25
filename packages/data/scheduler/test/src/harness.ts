import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import SQLite from 'better-sqlite3'
import { CamelCasePlugin, Kysely, SqliteDialect } from 'kysely'
import type { SchedulerDatabase } from '@pikku/addon-scheduler/types'

const SCHEMA = (dialect: 'sqlite' | 'postgres') =>
  readFileSync(fileURLToPath(new URL(`../../db/${dialect}/0001-scheduler.sql`, import.meta.url)), 'utf8')

export const schemaSql = SCHEMA

/**
 * A real database on the addon's own shipped schema, so a test proves the SQL
 * and the Kysely types agree. The CamelCasePlugin is how a consumer maps the
 * snake_case columns onto the camelCase `SchedulerDatabase` interface.
 */
export const createTestDb = (): Kysely<SchedulerDatabase> => {
  const sqlite = new SQLite(':memory:')
  sqlite.exec(SCHEMA('sqlite'))
  return new Kysely<SchedulerDatabase>({
    dialect: new SqliteDialect({ database: sqlite }),
    plugins: [new CamelCasePlugin()],
  })
}

type Body = (services: never, data: never, wire: never) => unknown
type Input<F extends { func: Body }> = F['func'] extends (services: never, data: infer In, wire: never) => unknown ? In : never
type Output<F extends { func: Body }> = Exclude<Awaited<ReturnType<F['func']>>, void>

/** Runs a function's body with only the services it uses. */
export const call = <F extends { func: Body }>(fn: F, kysely: Kysely<SchedulerDatabase>, data: Input<F>): Promise<Output<F>> =>
  (fn.func as (services: unknown, data: unknown, wire: unknown) => Promise<Output<F>>)({ kysely }, data, {})

export const refusal = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise
  } catch (error) {
    return String((error as Error).message).split(':')[0]!
  }
  return 'accepted'
}

/** Weekly Mon-Fri 09:00-12:00 and 13:00-17:00 in Berlin, and a 60 minute type. */
export const seedBusiness = async (kysely: Kysely<SchedulerDatabase>, timeZone = 'Europe/Berlin') => {
  const now = new Date().toISOString()
  await kysely
    .insertInto('schedulerAppointmentType')
    .values({
      id: 'consult',
      name: 'Consultation',
      description: null,
      durationMinutes: 60,
      priceMinor: 8000,
      currency: 'EUR',
      minNoticeMinutes: 120,
      maxHorizonDays: 60,
      active: 1,
      createdAt: now,
      updatedAt: now,
    })
    .execute()
  for (let weekday = 1; weekday <= 5; weekday++) {
    for (const [startTime, endTime] of [
      ['09:00', '12:00'],
      ['13:00', '17:00'],
    ] as const) {
      await kysely
        .insertInto('schedulerAvailabilityRule')
        .values({ id: `rule-${weekday}-${startTime}`, timeZone, weekday, startTime, endTime, createdAt: now })
        .execute()
    }
  }
}

/** The first Monday at least ten days from now, as a calendar date. */
export const upcomingMonday = (): string => {
  const date = new Date(Date.now() + 10 * 86_400_000)
  while (date.getUTCDay() !== 1) date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}
