import { pikkuFunc } from '#pikku/addon/function'
import { AddSubscriberInput } from '../../lib/audience.schemas.js'
import { requireKnownIds } from '../../lib/audience.js'
import { requireEmail, requireLocale, requireName, unique } from '../../lib/input.js'
import { Ok } from '../../lib/schemas.js'
import { UNOWNED_RUN } from '../../lib/workflow-run.js'

export const addSubscriber = pikkuFunc({
  description:
    'Invite an address, to any lists. It gets the same confirmation email as a signup: nobody becomes confirmed without using its link',
  node: { displayName: 'Add Subscriber', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: AddSubscriberInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data, { rpc }) => {
    const listIds = unique(data.listIds ?? [])
    await requireKnownIds(kysely, { listIds, tagIds: [] })
    await rpc.startWorkflow(
      'subscriptionConfirmationWorkflow',
      {
        requestId: crypto.randomUUID(),
        email: requireEmail(data.email),
        name: data.name === undefined ? undefined : requireName(data.name),
        locale: data.locale === undefined ? undefined : requireLocale(data.locale),
        listIds,
        source: data.source,
      },
      UNOWNED_RUN
    )
    return { ok: true }
  },
})
