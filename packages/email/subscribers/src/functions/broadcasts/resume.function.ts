import { pikkuFunc } from '#pikku/addon/function'
import { MissingServiceError } from '@pikku/core/errors'
import { ResumeBroadcastInput } from '../../lib/broadcast.schemas.js'
import { requireEmails, requireEmailService } from '../../lib/config.js'
import { completeBroadcast, loadMailSettings } from '../../lib/delivery.js'
import { conflict, refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'
import { requireSendableTemplate } from '../../lib/templates-for-send.js'
import { UNOWNED_RUN } from '../../lib/workflow-run.js'

export const resumeBroadcast = pikkuFunc({
  description:
    'Continue a halted or stalled broadcast with the recipients still pending, if the deployed template is the version it started with',
  node: { displayName: 'Resume Broadcast', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: ResumeBroadcastInput,
  output: Ok,
  tags: ['addon'],
  func: async (
    { kysely, subscribersLinks, variables, emailService, workflowService, subscribersEmails },
    data,
    { rpc }
  ) => {
    if (!workflowService) throw new MissingServiceError('workflowService')
    const broadcast = await kysely
      .selectFrom('subscribersBroadcast')
      .selectAll()
      .where('id', '=', data.broadcastId)
      .executeTakeFirst()
    if (!broadcast) throw refuse('NOT_FOUND')
    requireEmailService({ emailService })
    await loadMailSettings({ subscribersLinks, variables })
    await requireSendableTemplate(requireEmails({ subscribersEmails }), broadcast.templateName, broadcast.templateVersion)

    if (data.retryFailed) {
      await kysely
        .updateTable('subscribersSend')
        .set({ status: 'pending', claimedAt: null, detail: null })
        .where('broadcastId', '=', broadcast.id)
        .where('status', '=', 'failed')
        .execute()
    }
    const batches = await kysely
      .selectFrom('subscribersSend')
      .select('batch')
      .distinct()
      .where('broadcastId', '=', broadcast.id)
      .where('status', '=', 'pending')
      .orderBy('batch')
      .execute()
    if (!batches.length) {
      // A run that was lost after its last send leaves only this to do.
      if (broadcast.status === 'queued' || broadcast.status === 'sending') {
        await completeBroadcast(kysely, broadcast.id)
        return { ok: true }
      }
      throw conflict('NOTHING_TO_RESUME')
    }
    await kysely
      .updateTable('subscribersBroadcast')
      .set({ status: 'queued', haltReason: null, completedAt: null })
      .where('id', '=', broadcast.id)
      .where('status', 'in', ['halted', 'sent'])
      .execute()
    await rpc.startWorkflow(
      'sendBroadcastWorkflow',
      {
        broadcastId: broadcast.id,
        batches: batches.map((row) => row.batch),
      },
      UNOWNED_RUN
    )
    return { ok: true }
  },
})
