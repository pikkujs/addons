import { pikkuFunc } from '#pikku/addon/function'
import { canInspectCurrentKey } from './permissions/model.js'
import { BudgetStatusInput } from './database/accounting.js'
import { BudgetStatusOutput } from './schemas.js'

export const getBudgetStatus = pikkuFunc({
  description: 'Show remaining allowances for a model on the current key.',
  input: BudgetStatusInput,
  output: BudgetStatusOutput,
  auth: true,
  scopes: ['gateway:budgets:read'],
  expose: true,
  remote: true,
  mcp: true,
  readonly: true,
  permissions: { canInspectCurrentKey },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getBudgetStatus(input),
})
