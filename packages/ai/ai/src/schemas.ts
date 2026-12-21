import { z } from 'zod'
import { identifier } from './catalog.js'
import { ModelOutput, PriceInfo, RouteOutput } from './database/discovery.js'
import { KeyDetailsSchema } from './database/keys.js'
import { BudgetDetailsSchema } from './database/policies.js'
import { budgetWindow, enforcement, positive } from './database/contracts.js'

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
const paginated = <T extends z.ZodType>(item: T) =>
  z.strictObject({ items: z.array(item), next: identifier.nullable() })
export const KeyPage = paginated(KeyDetailsSchema)
export const ModelPage = paginated(ModelOutput)
export const PricePage = paginated(PriceInfo)
export const RoutePage = paginated(RouteOutput)
export const BudgetPage = paginated(BudgetDetailsSchema)
export const RevisionReceipt = z.strictObject({
  id: identifier,
  revision: positive,
})
export const PolicyReceipt = RevisionReceipt.extend({ etag: z.string() })
export const ImportReceipt = z.strictObject({
  version: identifier,
  digest: identifier,
})
export const ActivationReceipt = z.strictObject({
  version: identifier,
  previousVersion: identifier.nullable(),
})
