import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { recordSignup } from '../../lib/confirmation.js'
import { ConfirmationRequest, SignupResult } from '../../lib/internal.schemas.js'

export const recordSubscriptionSignup = pikkuSessionlessFunc({
  description: 'Workflow step: record a signup and decide whether its confirmation email is due',
  node: { displayName: 'Record Subscription Signup', category: 'Internal', type: 'action' },
  input: ConfirmationRequest,
  output: SignupResult,
  tags: ['addon'],
  func: async ({ kysely }, data) => ({ due: await recordSignup({ kysely }, data.requestId) }),
})
