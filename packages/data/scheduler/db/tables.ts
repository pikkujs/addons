import { defineTables } from '@pikku/core/db'

/**
 * The tables this addon ships. `pikku all` publishes the declaration and the
 * consumer's `pikku db generate` creates the tables in its own migrations.
 * Every name carries the prefix the consumer wires the addon under
 * (`scheduler_`).
 *
 * Instants are UTC ISO-8601 text with a fixed `.sssZ` shape, so string order is
 * time order on every engine.
 */
export const tables = defineTables({
  schedulerAppointmentType: {
    columns: {
      id: { type: 'key', primaryKey: true },
      name: { type: 'text', required: true, maxLength: 200 },
      description: { type: 'text', maxLength: 2000 },
      durationMinutes: { type: 'integer', required: true, min: 5, max: 1440 },
      priceMinor: { type: 'integer', required: true, default: 0, min: 0 },
      currency: { type: 'text', required: true, minLength: 3, maxLength: 3 },
      minNoticeMinutes: { type: 'integer', required: true, default: 120, min: 0, max: 525_600 },
      maxHorizonDays: { type: 'integer', required: true, default: 60, min: 1, max: 730 },
      active: { type: 'integer', required: true, default: 1, min: 0, max: 1, index: true },
      createdAt: { type: 'text', required: true },
      updatedAt: { type: 'text', required: true },
    },
  },
  schedulerAvailabilityRule: {
    columns: {
      id: { type: 'key', primaryKey: true },
      timeZone: { type: 'text', required: true },
      weekday: { type: 'integer', required: true, min: 1, max: 7 },
      startTime: { type: 'text', required: true },
      endTime: { type: 'text', required: true },
      createdAt: { type: 'text', required: true },
    },
  },
  schedulerAvailabilityException: {
    columns: {
      id: { type: 'key', primaryKey: true },
      timeZone: { type: 'text', required: true },
      date: { type: 'key', required: true, index: true },
      startTime: { type: 'text' },
      endTime: { type: 'text' },
      createdAt: { type: 'text', required: true },
    },
  },
  schedulerAppointment: {
    columns: {
      id: { type: 'key', primaryKey: true },
      typeId: { references: 'schedulerAppointmentType.id', required: true, index: true },
      startsAt: { type: 'key', required: true, index: true },
      endsAt: { type: 'text', required: true },
      timeZone: { type: 'text', required: true },
      status: { type: 'text', required: true, default: 'booked', enum: ['booked', 'cancelled'] },
      customerName: { type: 'text', required: true, security: 'pii', maxLength: 200 },
      customerEmail: { type: 'text', required: true, security: 'pii', format: 'email', maxLength: 254 },
      customerNotes: { type: 'text', security: 'pii', maxLength: 2000 },
      manageTokenHash: { type: 'key', required: true, unique: true, security: 'secret', form: 'hashed' },
      createdAt: { type: 'text', required: true },
      updatedAt: { type: 'text', required: true },
      cancelledAt: { type: 'text' },
      revision: { type: 'integer', required: true, default: 0, min: 0 },
    },
  },
  schedulerCalendarLock: {
    columns: {
      id: { type: 'key', primaryKey: true },
      version: { type: 'integer', required: true, default: 0 },
    },
  },
})
