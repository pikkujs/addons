import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { PurgeInput, PurgeResult } from '../../lib/internal.schemas.js'
import { purgeExpired } from '../../lib/purge.js'

export const purgeExpiredSignups = pikkuSessionlessFunc({
  description:
    'Server only: remove expired signups and the pending subscribers nobody confirmed. Each signup does some of this; schedule it if signups are rare',
  node: { displayName: 'Purge Expired Signups', category: 'Internal', type: 'action' },
  input: PurgeInput,
  output: PurgeResult,
  tags: ['addon'],
  func: async ({ kysely }) => ({ removed: await purgeExpired(kysely, 500) }),
})
