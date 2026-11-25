import { pikkuWorkflowFunc } from '#pikku/addon/workflow'
import { ConfirmationRequest, ConfirmationResult } from '../lib/internal.schemas.js'

export const subscriptionConfirmationWorkflow = pikkuWorkflowFunc({
  description: 'Record a signup and send its confirmation email',
  input: ConfirmationRequest,
  output: ConfirmationResult,
  tags: ['addon'],
  auth: false,
  func: async (_services, data, { workflow }) => {
    const signup = await workflow.do('Record the signup', 'recordSubscriptionSignup', data)
    return await workflow.do('Send the confirmation email', 'deliverSubscriptionConfirmation', {
      requestId: data.requestId,
      email: data.email,
      locale: data.locale,
      due: signup.due,
    })
  },
})
