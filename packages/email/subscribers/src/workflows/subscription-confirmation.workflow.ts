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
    // Not retried: the allowance counted one email, and a provider can accept one and still report an error.
    return await workflow.do(
      'Send the confirmation email',
      'deliverSubscriptionConfirmation',
      { requestId: data.requestId, due: signup.due },
      { retries: 0 }
    )
  },
})
