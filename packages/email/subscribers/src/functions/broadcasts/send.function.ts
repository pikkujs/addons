import { pikkuFunc } from '#pikku/addon/function'
import { MissingServiceError } from '@pikku/core/errors'
import { hashAudience, requireKnownIds, requireSelection, resolveRecipients } from '../../lib/audience.js'
import { SendBroadcastInput, SendBroadcastOutput } from '../../lib/broadcast.schemas.js'
import { requireEmails, requireEmailService } from '../../lib/config.js'
import { sha256Hex } from '../../lib/crypto.js'
import { loadMailSettings } from '../../lib/delivery.js'
import { conflict, refuse } from '../../lib/errors.js'
import { BATCH_SIZE, MAX_RECIPIENTS } from '../../lib/schemas.js'
import { requireSendableTemplate } from '../../lib/templates-for-send.js'
import { UNOWNED_RUN } from '../../lib/workflow-run.js'

const INSERT_CHUNK = 100

export const sendBroadcast = pikkuFunc({
  description:
    'Send a deployed broadcast template to lists and tags. Needs an explicit confirm naming the template version and audience hash of a preview, and is refused if either changed',
  node: { displayName: 'Send Broadcast', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: SendBroadcastInput,
  output: SendBroadcastOutput,
  tags: ['addon'],
  func: async (
    { kysely, subscribersLinks, variables, emailService, workflowService, subscribersEmails },
    data,
    { rpc, session }
  ) => {
    if (data.confirm !== true) throw refuse('INVALID_INPUT', 'confirm must be true')
    if (!workflowService) throw new MissingServiceError('workflowService')
    const emails = requireEmails({ subscribersEmails })
    requireEmailService({ emailService })
    // Misconfiguration is refused here, before a broadcast exists.
    await loadMailSettings({ subscribersLinks, variables })
    await requireSendableTemplate(emails, data.templateName, data.templateVersion)
    const selection = requireSelection(data.listIds, data.tagIds)
    await requireKnownIds(kysely, selection)
    // One broadcast per template version and selection, so a repeated or
    // concurrent confirm cannot start a second one.
    const sendKey = await sha256Hex(
      JSON.stringify([data.templateName, data.templateVersion, selection.listIds, selection.tagIds])
    )
    const userId = session?.userId ?? null
    const broadcastId = crypto.randomUUID()

    const recipientCount = await kysely.transaction().execute(async (trx) => {
      const existing = await trx
        .selectFrom('subscribersBroadcast')
        .select('id')
        .where('sendKey', '=', sendKey)
        .executeTakeFirst()
      if (existing) throw conflict('ALREADY_SENT')
      const recipients = await resolveRecipients(trx, selection)
      const audienceHash = await hashAudience(selection, recipients)
      if (audienceHash !== data.audienceHash) throw conflict('AUDIENCE_CHANGED')
      if (!recipients.length) throw refuse('NO_RECIPIENTS')
      if (recipients.length > MAX_RECIPIENTS) throw refuse('TOO_MANY_RECIPIENTS')

      const inserted = await trx
        .insertInto('subscribersBroadcast')
        .values({
          id: broadcastId,
          templateName: data.templateName,
          templateVersion: data.templateVersion,
          listIds: JSON.stringify(selection.listIds),
          tagIds: JSON.stringify(selection.tagIds),
          audienceHash,
          sendKey,
          status: 'queued',
          recipientCount: recipients.length,
          createdBy: userId,
          createdAt: new Date().toISOString(),
        })
        .onConflict((onConflict) => onConflict.column('sendKey').doNothing())
        .executeTakeFirst()
      if (!inserted.numInsertedOrUpdatedRows) throw conflict('ALREADY_SENT')

      // The snapshot: exactly the people the confirm named.
      for (let start = 0; start < recipients.length; start += INSERT_CHUNK) {
        await trx
          .insertInto('subscribersSend')
          .values(
            recipients.slice(start, start + INSERT_CHUNK).map((subscriberId, index) => ({
              id: crypto.randomUUID(),
              broadcastId,
              subscriberId,
              batch: Math.floor((start + index) / BATCH_SIZE),
              status: 'pending' as const,
            }))
          )
          .execute()
      }
      return recipients.length
    })

    await rpc.startWorkflow(
      'sendBroadcastWorkflow',
      {
        broadcastId,
        batches: Array.from({ length: Math.ceil(recipientCount / BATCH_SIZE) }, (_, batch) => batch),
      },
      UNOWNED_RUN
    )
    return { broadcastId, recipientCount }
  },
})
