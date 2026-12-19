import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { completeBroadcast } from '../../lib/delivery.js'
import { BroadcastRef, BroadcastState } from '../../lib/internal.schemas.js'

export const finishBroadcast = pikkuSessionlessFunc({
  description: 'Workflow step: mark a broadcast sent once nobody is left pending',
  node: { displayName: 'Finish Broadcast', category: 'Internal', type: 'action' },
  input: BroadcastRef,
  output: BroadcastState,
  tags: ['addon'],
  func: async ({ kysely }, data) => ({ status: await completeBroadcast(kysely, data.broadcastId) }),
})
