import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { requireConfirmationSetup } from '../../lib/confirmation.js'
import { requireEmail, requireLocale, requireName, unique } from '../../lib/input.js'
import { SubscribeInput } from '../../lib/public.schemas.js'
import { Ok } from '../../lib/schemas.js'
import { UNOWNED_RUN } from '../../lib/workflow-run.js'

/**
 * Does no work that depends on the address: it starts a workflow and answers the
 * same for a new, pending, confirmed, unsubscribed or suppressed one. Without a
 * queue the run happens within this call, so its failure is logged and not
 * answered: only some addresses are due an email, and an error would tell which.
 */
export const subscribe = pikkuSessionlessFunc({
  description:
    'Sign an email address up. A confirmation email follows, and nothing changes until its link is used. The answer is the same for every address',
  node: { displayName: 'Subscribe', category: 'Signup', type: 'action' },
  expose: true,
  auth: false,
  input: SubscribeInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely, logger, variables, emailService, subscribersEmails, queueService }, data, { rpc }) => {
    await requireConfirmationSetup({ variables, emailService, subscribersEmails })
    const email = requireEmail(data.email)
    const name = data.name === undefined ? undefined : requireName(data.name)
    const locale = data.locale === undefined ? undefined : requireLocale(data.locale)
    const wanted = unique(data.listIds ?? [])
    const open = wanted.length
      ? await kysely.selectFrom('subscribersList').select('id').where('id', 'in', wanted).where('isPublic', '=', 1).execute()
      : []
    try {
      await rpc.startWorkflow(
        'subscriptionConfirmationWorkflow',
        {
          requestId: crypto.randomUUID(),
          email,
          name,
          locale,
          listIds: open.map((list) => list.id),
          source: data.source ?? 'signup',
        },
        UNOWNED_RUN
      )
    } catch (error) {
      if (queueService) throw error
      logger.error(`A signup could not be completed: ${error instanceof Error ? error.message : String(error)}`)
    }
    return { ok: true }
  },
})
