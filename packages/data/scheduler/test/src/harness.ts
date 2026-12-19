import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import SQLite from 'better-sqlite3'
import { CamelCasePlugin, Kysely, SqliteDialect, type KyselyPlugin } from 'kysely'
import { applyPikkuSchemas } from '@pikku/kysely'
import { CFWorkerSchemaService } from '@pikku/schema-cfworker'
import type { SchedulerDatabase } from '@pikku/addon-scheduler/types'
import { tables } from '../../db/tables.js'
import { hashManageToken, newManageToken } from '../../src/lib/bookings.js'

/** Creates the declared tables with the compiler `pikku db generate` writes its migrations with. */
export const applySchema = async (db: Kysely<any>) => {
  await applyPikkuSchemas(db, [{ name: 'scheduler', tables }])
}

/**
 * A real database on the declared tables, so a test proves the declaration and
 * the Kysely types agree. The CamelCasePlugin is how a consumer maps the
 * snake_case columns onto the camelCase `SchedulerDatabase` interface.
 */
export const openTestDb = async (...plugins: ((sqlite: SQLite.Database) => KyselyPlugin)[]) => {
  const sqlite = new SQLite(':memory:')
  const dialect = new SqliteDialect({ database: sqlite })
  await applySchema(new Kysely({ dialect }))
  return new Kysely<SchedulerDatabase>({
    dialect,
    plugins: [new CamelCasePlugin(), ...plugins.map((plugin) => plugin(sqlite))],
  })
}

export const createTestDb = () => openTestDb()

type Body = (services: never, data: never, wire: never) => unknown
type Input<F extends { func: Body }> = F['func'] extends (services: never, data: infer In, wire: never) => unknown ? In : never
type Output<F extends { func: Body }> = Exclude<Awaited<ReturnType<F['func']>>, void>

/** Runs a function's body with only the services it uses. */
export const call = <F extends { func: Body }>(fn: F, kysely: Kysely<SchedulerDatabase>, data: Input<F>): Promise<Output<F>> =>
  (fn.func as (services: unknown, data: unknown, wire: unknown) => Promise<Output<F>>)({ kysely }, data, {})

const validator = new CFWorkerSchemaService({ debug: () => {}, info: () => {}, warn: () => {}, error: () => {} } as never)

/** Validates against the JSON Schema `pikku all` generated, as the runtime does before a body runs. */
export const validateInput = (name: string, data: unknown): void => {
  const schemaName = `${name[0]!.toUpperCase()}${name.slice(1)}Input`
  const file = fileURLToPath(new URL(`../../.pikku/addon/schemas/schemas/${schemaName}.schema.json`, import.meta.url))
  validator.compileSchema(schemaName, JSON.parse(readFileSync(file, 'utf8')))
  validator.validateSchema(schemaName, data)
}

/** The path of a call through the runtime: schema validation, then the body. */
export const invoke = async <F extends { func: Body }>(
  name: string,
  fn: F,
  kysely: Kysely<SchedulerDatabase>,
  data: unknown
): Promise<Output<F>> => {
  validateInput(name, data)
  return await call(fn, kysely, data as Input<F>)
}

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

export const addType = async (
  kysely: Kysely<SchedulerDatabase>,
  id: string,
  durationMinutes: number,
  minNoticeMinutes = 0
) => {
  const now = new Date().toISOString()
  await kysely
    .insertInto('schedulerAppointmentType')
    .values({ id, name: id, description: null, durationMinutes, priceMinor: 0, currency: 'EUR', minNoticeMinutes, maxHorizonDays: 60, active: 1, createdAt: now, updatedAt: now })
    .execute()
}

/** A stored booking at any time, for the cases `createBooking` cannot produce: past, or inside the notice. */
export const insertBooking = async (kysely: Kysely<SchedulerDatabase>, typeId: string, start: number) => {
  const manageToken = newManageToken()
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await kysely
    .insertInto('schedulerAppointment')
    .values({
      id,
      typeId,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + 3_600_000).toISOString(),
      timeZone: 'UTC',
      status: 'booked',
      customerName: 'Ada',
      customerEmail: 'ada@example.com',
      customerNotes: null,
      manageTokenHash: hashManageToken(manageToken),
      createdAt: now,
      updatedAt: now,
      cancelledAt: null,
      revision: 0,
    })
    .execute()
  return { id, manageToken }
}
