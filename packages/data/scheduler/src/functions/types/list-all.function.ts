import { z } from 'zod'
import { pikkuFunc } from '#pikku/addon/function'
import { EmptyInput } from '../../lib/schemas.js'
import { ListAllAppointmentTypesOutput } from '../../lib/owner.schemas.js'

export const listAllAppointmentTypes = pikkuFunc({
  description: 'List every appointment type, including inactive ones, for the owner',
  node: { displayName: 'List All Appointment Types', category: 'Types', type: 'action' },
  input: EmptyInput,
  output: ListAllAppointmentTypesOutput,
  tags: ['addon'],
  scopes: ['scheduler:manage'],
  func: async ({ kysely }) => {
    const rows = await kysely.selectFrom('schedulerAppointmentType').selectAll().orderBy('name').execute()
    return { types: rows.map((row) => ({ ...row, active: row.active === 1 })) }
  },
})
