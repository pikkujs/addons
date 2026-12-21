import { z } from 'zod'
import { identifier } from './catalog.js'
import { budgetWindow, enforcement } from './database/contracts.js'

const amount = z.number().int().nonnegative()
export const BudgetStatusOutput = z.strictObject({
  model: identifier,
  asOf: amount,
  eligible: z.boolean(),
  limits: z.array(
    z.strictObject({
      id: identifier,
      period: budgetWindow,
      enforcement,
      limitMicros: amount,
      settledMicros: amount,
      heldMicros: amount,
      remainingMicros: amount,
      nextReleaseAt: amount.nullable(),
    })
  ),
})
