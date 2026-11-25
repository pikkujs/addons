import { createHash, randomBytes } from 'node:crypto'
import type { Kysely, Selectable } from 'kysely'
import type { SchedulerDatabase } from '../../types/application-types.js'
import { AppointmentNotFoundError, SlotUnavailableError } from './scheduler-errors.js'
import { computeSlots, type Slot } from './slots.js'
import { toIso } from './time.js'

export type Db = Kysely<SchedulerDatabase>
export type AppointmentType = Selectable<SchedulerDatabase['schedulerAppointmentType']>
export type AppointmentRow = Selectable<SchedulerDatabase['schedulerAppointment']>

export const newManageToken = (): string => randomBytes(32).toString('base64url')

export const hashManageToken = (token: string): string => createHash('sha256').update(token).digest('hex')

/**
 * Free slots of a type inside `[from, to)`. Reads the rules, the exceptions and
 * the booked appointments that touch the range, so inside a locked transaction
 * the answer cannot be stale. `ignoreAppointmentId` leaves one booking out, for
 * moving it onto a time it partly overlaps.
 */
export const freeSlots = async (
  db: Db,
  type: AppointmentType,
  from: number,
  to: number,
  now: number,
  ignoreAppointmentId?: string
): Promise<Slot[]> => {
  const [rules, exceptions, booked] = await Promise.all([
    db.selectFrom('schedulerAvailabilityRule').selectAll().execute(),
    db.selectFrom('schedulerAvailabilityException').selectAll().execute(),
    db
      .selectFrom('schedulerAppointment')
      .select(['id', 'startsAt', 'endsAt'])
      .where('status', '=', 'booked')
      .where('startsAt', '<', toIso(to + type.durationMinutes * 60_000))
      .where('endsAt', '>', toIso(from))
      .execute(),
  ])
  return computeSlots({
    type,
    rules,
    exceptions,
    busy: booked
      .filter((row) => row.id !== ignoreAppointmentId)
      .map((row) => ({ start: Date.parse(row.startsAt), end: Date.parse(row.endsAt) })),
    now,
    from,
    to,
  })
}

/**
 * Takes the calendar lock. Every transaction that books or moves an appointment
 * updates the one lock row before it reads, so on Postgres and MySQL the second
 * transaction waits for the first to commit and then sees its appointment, and
 * on SQLite the first write opens the write transaction. A concurrent request
 * for the same time therefore reads the winner's row and is refused.
 */
export const lockCalendar = async (trx: Db): Promise<void> => {
  await trx
    .insertInto('schedulerCalendarLock')
    .values({ id: 'calendar', version: 0 })
    .onConflict((oc) => oc.column('id').doNothing())
    .execute()
  await trx
    .updateTable('schedulerCalendarLock')
    .set((eb) => ({ version: eb('version', '+', 1) }))
    .where('id', '=', 'calendar')
    .execute()
}

/** Throws unless `start` is one of the type's free slots right now. Call it after `lockCalendar`. */
export const assertSlotFree = async (
  trx: Db,
  type: AppointmentType,
  start: number,
  now: number,
  ignoreAppointmentId?: string
): Promise<void> => {
  const slots = await freeSlots(trx, type, start, start + 1, now, ignoreAppointmentId)
  if (!slots.some((slot) => slot.start === start)) throw new SlotUnavailableError()
}

export const findByToken = async (db: Db, manageToken: string) => {
  const row = await db
    .selectFrom('schedulerAppointment as a')
    .innerJoin('schedulerAppointmentType as t', 't.id', 'a.typeId')
    .select(['a.id', 'a.typeId', 't.name as typeName', 'a.startsAt', 'a.endsAt', 'a.timeZone', 'a.status', 'a.customerName', 'a.customerEmail', 'a.customerNotes'])
    .where('a.manageTokenHash', '=', hashManageToken(manageToken))
    .executeTakeFirst()
  if (!row) throw new AppointmentNotFoundError()
  return row
}

export type Booking = Awaited<ReturnType<typeof findByToken>>

export const findById = async (db: Db, id: string): Promise<Booking> => {
  const row = await db
    .selectFrom('schedulerAppointment as a')
    .innerJoin('schedulerAppointmentType as t', 't.id', 'a.typeId')
    .select(['a.id', 'a.typeId', 't.name as typeName', 'a.startsAt', 'a.endsAt', 'a.timeZone', 'a.status', 'a.customerName', 'a.customerEmail', 'a.customerNotes'])
    .where('a.id', '=', id)
    .executeTakeFirst()
  if (!row) throw new AppointmentNotFoundError()
  return row
}

/** Cancelling frees the time and needs no lock. Cancelling twice is a no-op. */
export const cancelById = async (db: Db, id: string): Promise<Booking> => {
  const now = new Date().toISOString()
  await db
    .updateTable('schedulerAppointment')
    .set({ status: 'cancelled', cancelledAt: now, updatedAt: now })
    .where('id', '=', id)
    .where('status', '=', 'booked')
    .execute()
  return await findById(db, id)
}
