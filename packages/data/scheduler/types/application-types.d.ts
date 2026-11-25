import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { Kysely } from 'kysely'

/**
 * The tables this addon ships, declared in `db/sqlite` and `db/postgres` and
 * published to consumers by `pikku db export`. Both dialect files are
 * byte-identical.
 *
 * Instants (`startsAt`, `endsAt`, the timestamps) are UTC ISO-8601 strings with
 * a fixed `.sssZ` shape, so string order is time order. Wall-clock fields
 * (`date`, `startTime`, `endTime`) are local to the row's `timeZone`.
 * Money is an integer in the currency's minor unit. Booleans are INTEGER 0/1.
 */
export interface SchedulerDatabase {
  schedulerAppointmentType: {
    id: string
    name: string
    description: string | null
    durationMinutes: number
    priceMinor: number
    /** Three-letter ISO 4217 code, upper case. */
    currency: string
    /** A slot starting sooner than this from now is not offered. */
    minNoticeMinutes: number
    /** A slot starting later than this many days from now is not offered. */
    maxHorizonDays: number
    active: number
    createdAt: string
    updatedAt: string
  }
  /** A weekly opening window: `weekday` is ISO, 1 = Monday to 7 = Sunday. */
  schedulerAvailabilityRule: {
    id: string
    timeZone: string
    weekday: number
    /** `HH:MM`, local to `timeZone`. */
    startTime: string
    endTime: string
    createdAt: string
  }
  /**
   * Replaces the weekly rules of the same time zone for one local `date`. With
   * times it is an opening window; without, the day is closed. Several rows may
   * share a date.
   */
  schedulerAvailabilityException: {
    id: string
    timeZone: string
    /** `YYYY-MM-DD`, local to `timeZone`. */
    date: string
    startTime: string | null
    endTime: string | null
    createdAt: string
  }
  schedulerAppointment: {
    id: string
    typeId: string
    startsAt: string
    endsAt: string
    /** The customer's zone, kept so a message can show their local time. */
    timeZone: string
    status: 'booked' | 'cancelled'
    customerName: string
    customerEmail: string
    customerNotes: string | null
    /** SHA-256 of the manage token. The token itself is never stored. */
    manageTokenHash: string
    createdAt: string
    updatedAt: string
    cancelledAt: string | null
  }
  /**
   * One row, `calendar`. A booking transaction updates it first, so concurrent
   * bookings queue behind each other on every engine.
   */
  schedulerCalendarLock: {
    id: string
    version: number
  }
}

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {}

export interface SingletonServices extends CoreSingletonServices<Config> {
  kysely: Kysely<SchedulerDatabase>
}

export interface Services extends CoreServices<SingletonServices> {}
