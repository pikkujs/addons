import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { deliverBatch } from '../../lib/delivery.js'
import { BatchInput, Ok } from '../../lib/internal.schemas.js'

export const sendBroadcastBatch = pikkuSessionlessFunc({
  description: 'Workflow step: send the still pending recipients of one batch of a confirmed broadcast',
  node: { displayName: 'Send Broadcast Batch', category: 'Internal', type: 'action' },
  input: BatchInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely, logger, subscribersLinks, variables, emailService, subscribersEmails }, data) => {
    await deliverBatch({ kysely, logger, subscribersLinks, variables, emailService, subscribersEmails }, data.broadcastId, data.batch)
    return { ok: true }
  },
})
