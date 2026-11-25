import { pikkuFunc } from '#pikku/addon/function'
import { AppointmentTypeNotFoundError } from '../../lib/scheduler-errors.js'
import { SaveAppointmentTypeInput, SaveAppointmentTypeOutput } from '../../lib/owner.schemas.js'

export const saveAppointmentType = pikkuFunc({
  description: 'Create or update an appointment type: name, duration, price and currency, minimum notice, booking horizon and whether it is bookable',
  node: { displayName: 'Save Appointment Type', category: 'Types', type: 'action' },
  input: SaveAppointmentTypeInput,
  output: SaveAppointmentTypeOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }, data) => {
    const now = new Date().toISOString()
    const fields = {
      name: data.name,
      description: data.description ?? null,
      durationMinutes: data.durationMinutes,
      priceMinor: data.priceMinor,
      currency: data.currency,
      ...(data.minNoticeMinutes !== undefined && { minNoticeMinutes: data.minNoticeMinutes }),
      ...(data.maxHorizonDays !== undefined && { maxHorizonDays: data.maxHorizonDays }),
      ...(data.active !== undefined && { active: data.active ? 1 : 0 }),
      updatedAt: now,
    }
    const id = data.id ?? crypto.randomUUID()
    if (data.id) {
      const updated = await kysely.updateTable('schedulerAppointmentType').set(fields).where('id', '=', id).executeTakeFirst()
      if (!updated.numUpdatedRows) throw new AppointmentTypeNotFoundError()
    } else {
      await kysely
        .insertInto('schedulerAppointmentType')
        .values({ minNoticeMinutes: 120, maxHorizonDays: 60, active: 1, ...fields, id, createdAt: now })
        .execute()
    }
    const row = await kysely.selectFrom('schedulerAppointmentType').selectAll().where('id', '=', id).executeTakeFirstOrThrow()
    return { ...row, active: row.active === 1 }
  },
})
