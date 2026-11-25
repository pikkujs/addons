import { pikkuFunc } from '#pikku/addon/function'
import { LiftSuppressionInput } from '../../lib/audience.schemas.js'
import { conflict, refuse } from '../../lib/errors.js'
import { requireEmail } from '../../lib/input.js'
import { Ok } from '../../lib/schemas.js'

export const liftBounceSuppression = pikkuFunc({
  description:
    'Allow email to an address that was suppressed because it bounced, once the owner knows it works. A complaint cannot be lifted',
  node: { displayName: 'Lift Bounce Suppression', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: LiftSuppressionInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely, logger }, data, { session }) => {
    const email = requireEmail(data.email)
    // The reason is part of the delete: a complaint arriving meanwhile survives.
    const lifted = await kysely
      .deleteFrom('subscribersSuppression')
      .where('email', '=', email)
      .where('reason', '=', 'bounced')
      .executeTakeFirst()
    if (!lifted.numDeletedRows) {
      const remaining = await kysely
        .selectFrom('subscribersSuppression')
        .select('reason')
        .where('email', '=', email)
        .executeTakeFirst()
      if (!remaining) throw refuse('NOT_FOUND')
      throw conflict('COMPLAINT_STAYS')
    }
    logger.info(`A bounce suppression was lifted by ${session?.userId ?? 'an owner'}`)
    return { ok: true }
  },
})
