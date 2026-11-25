import { pikkuFunc } from '#pikku/addon/function'
import { HaltBroadcastInput } from '../../lib/broadcast.schemas.js'
import { halt } from '../../lib/delivery.js'
import { conflict, refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'

export const haltBroadcast = pikkuFunc({
  description:
    'Stop a queued or sending broadcast. No further email starts; one already with the email service is not recalled. Resume sends the rest',
  node: { displayName: 'Halt Broadcast', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: HaltBroadcastInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    if (await halt(kysely, data.broadcastId, 'owner')) return { ok: true }
    const broadcast = await kysely
      .selectFrom('subscribersBroadcast')
      .select('id')
      .where('id', '=', data.broadcastId)
      .executeTakeFirst()
    if (!broadcast) throw refuse('NOT_FOUND')
    throw conflict('NOTHING_TO_HALT')
  },
})
