import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { mailConfirmation } from '../../lib/confirmation.js'
import { ConfirmationResult, MailConfirmationInput } from '../../lib/internal.schemas.js'

export const deliverSubscriptionConfirmation = pikkuSessionlessFunc({
  description: 'Workflow step: email the confirmation link of a recorded signup, when one is due',
  node: { displayName: 'Deliver Subscription Confirmation', category: 'Internal', type: 'action' },
  input: MailConfirmationInput,
  output: ConfirmationResult,
  tags: ['addon'],
  func: async ({ kysely, variables, emailService, subscribersEmails }, data) => ({
    sent:
      data.due &&
      (await mailConfirmation({ kysely, variables, emailService, subscribersEmails }, data.requestId)),
  }),
})
