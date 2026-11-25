import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { freeSlots, loadAvailability } from '../../lib/bookings.js'
import { requireDayRange, requireTimeZone } from '../../lib/input.js'
import { ListFreeSlotsInput, ListFreeSlotsOutput } from '../../lib/booking.schemas.js'
import { refuse } from '../../lib/errors.js'
import { addDays, localDateTime, toIso, zonedInstant } from '../../lib/time.js'

export const listFreeSlots = pikkuSessionlessFunc({
  description:
    'List the free start times of an appointment type between two days in the customer\'s time zone, honouring weekly availability, date exceptions, existing bookings, the type\'s minimum notice and its booking horizon',
  node: { displayName: 'List Free Slots', category: 'Booking', type: 'action' },
  input: ListFreeSlotsInput,
  output: ListFreeSlotsOutput,
  tags: ['addon'],
  func: async ({ kysely }, { typeId, from, to, timeZone }) => {
    requireTimeZone(timeZone)
    requireDayRange(from, to)
    const type = await kysely
      .selectFrom('schedulerAppointmentType')
      .selectAll()
      .where('id', '=', typeId)
      .where('active', '=', 1)
      .executeTakeFirst()
    if (!type) throw refuse('TYPE_NOT_FOUND')
    const slots = await freeSlots(
      kysely,
      await loadAvailability(kysely),
      type,
      zonedInstant(from, '00:00', timeZone),
      zonedInstant(addDays(to, 1), '00:00', timeZone),
      Date.now()
    )
    return {
      typeId,
      timeZone,
      slots: slots.map((slot) => ({
        startsAt: toIso(slot.start),
        endsAt: toIso(slot.end),
        localStart: localDateTime(slot.start, timeZone),
      })),
    }
  },
})
