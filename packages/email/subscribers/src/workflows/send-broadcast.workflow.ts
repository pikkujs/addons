import { pikkuWorkflowFunc } from '#pikku/addon/workflow'
import { BroadcastState, SendBroadcastWorkflowInput } from '../lib/internal.schemas.js'

export const sendBroadcastWorkflow = pikkuWorkflowFunc({
  description: 'Send a confirmed broadcast in batches',
  input: SendBroadcastWorkflowInput,
  output: BroadcastState,
  tags: ['addon'],
  auth: false,
  func: async (_services, data, { workflow }) => {
    for (const batch of data.batches) {
      await workflow.do(`Send batch ${batch}`, 'sendBroadcastBatch', { broadcastId: data.broadcastId, batch })
    }
    return await workflow.do('Finish the broadcast', 'finishBroadcast', { broadcastId: data.broadcastId })
  },
})
