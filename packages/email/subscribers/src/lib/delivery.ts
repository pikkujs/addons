import type { SingletonServices, SubscribersDatabase } from '../../types/application-types.d.js'
import type { Kysely, Selectable } from 'kysely'
import {
  optionalAddress,
  optionalPageUrl,
  requireEmails,
  requireEmailService,
  requirePageUrl,
  SENDER_PATTERN,
  withToken,
} from './config.js'
import { broadcastTemplate, pickLocale, renderBroadcast, templateVersion } from './email-templates.js'
import { scrubbed } from './scrub.js'

/** This many failed sends in a row stop the broadcast, with the rest still pending. */
export const MAX_CONSECUTIVE_FAILURES = 5

type Broadcast = Selectable<SubscribersDatabase['subscribersBroadcast']>
type HaltReason = NonNullable<Broadcast['haltReason']>

export type DeliveryServices = Pick<
  SingletonServices,
  'kysely' | 'logger' | 'subscribersLinks' | 'variables' | 'emailService' | 'subscribersEmails'
>

/** The headers a broadcast carries, from the application's configured addresses. */
export const unsubscribeHeaders = (pageLink: string, oneClickLink: string | undefined): Record<string, string> =>
  oneClickLink
    ? { 'List-Unsubscribe': `<${oneClickLink}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
    : { 'List-Unsubscribe': `<${pageLink}>` }

export const loadMailSettings = async (services: Pick<SingletonServices, 'subscribersLinks' | 'variables'>) => {
  await services.subscribersLinks.assertReady()
  return {
    unsubscribeUrl: await requirePageUrl(services, 'SUBSCRIBERS_UNSUBSCRIBE_URL'),
    oneClickUrl: await optionalPageUrl(services, 'SUBSCRIBERS_ONE_CLICK_URL'),
    from: await optionalAddress(services, 'SUBSCRIBERS_FROM', SENDER_PATTERN),
  }
}

/** Halts a queued or sending broadcast, and says whether it was one. */
export const halt = async (kysely: Kysely<SubscribersDatabase>, broadcastId: string, haltReason: HaltReason) => {
  const halted = await kysely
    .updateTable('subscribersBroadcast')
    .set({ status: 'halted', haltReason })
    .where('id', '=', broadcastId)
    .where('status', 'in', ['queued', 'sending'])
    .executeTakeFirst()
  return !!halted.numUpdatedRows
}

const statusOf = async (kysely: Kysely<SubscribersDatabase>, broadcastId: string) =>
  (await kysely.selectFrom('subscribersBroadcast').select('status').where('id', '=', broadcastId).executeTakeFirst())
    ?.status

/**
 * Sends the still pending recipients of one batch.
 *
 * Each recipient is claimed (`pending` to `sending`) by a conditional update
 * before the email goes out, so no replay, retry or second run of the workflow
 * sends to a claimed or recorded recipient. If the process dies between the
 * claim and the record of the outcome, the row stays `sending`: that person got
 * the email once or not at all, and is not sent it again.
 */
export const deliverBatch = async (services: DeliveryServices, broadcastId: string, batch: number): Promise<void> => {
  const { kysely, logger } = services
  const emails = requireEmails(services)
  const emailService = requireEmailService(services)

  await kysely
    .updateTable('subscribersBroadcast')
    .set({ status: 'sending' })
    .where('id', '=', broadcastId)
    .where('status', '=', 'queued')
    .execute()
  const broadcast = await kysely.selectFrom('subscribersBroadcast').selectAll().where('id', '=', broadcastId).executeTakeFirst()
  if (!broadcast || broadcast.status !== 'sending') return

  const pending = await kysely
    .selectFrom('subscribersSend')
    .select(['id', 'subscriberId'])
    .where('broadcastId', '=', broadcastId)
    .where('batch', '=', batch)
    .where('status', '=', 'pending')
    .orderBy('id')
    .execute()
  if (!pending.length) return

  const settings = await loadMailSettings(services)
  let failures = 0

  for (const row of pending) {
    const asset = broadcastTemplate(emails, broadcast.templateName)
    if (!asset) {
      await halt(kysely, broadcastId, 'template-missing')
      return
    }
    if ((await templateVersion(asset)) !== broadcast.templateVersion) {
      await halt(kysely, broadcastId, 'template-changed')
      return
    }

    const claim = await kysely
      .updateTable('subscribersSend')
      .set({ status: 'sending', claimedAt: new Date().toISOString() })
      .where('id', '=', row.id)
      .where('status', '=', 'pending')
      .executeTakeFirst()
    if (!claim.numUpdatedRows) continue

    const record = async (fields: Partial<SubscribersDatabase['subscribersSend']>) => {
      await kysely.updateTable('subscribersSend').set(fields).where('id', '=', row.id).execute()
    }
    const release = () => record({ status: 'pending', claimedAt: null })

    // The last look before the send: the broadcast, then the person.
    if ((await statusOf(kysely, broadcastId)) !== 'sending') return await release()
    const subscriber = await kysely
      .selectFrom('subscribersSubscriber')
      .leftJoin('subscribersSuppression', 'subscribersSuppression.email', 'subscribersSubscriber.email')
      .select([
        'subscribersSubscriber.id',
        'subscribersSubscriber.email',
        'subscribersSubscriber.name',
        'subscribersSubscriber.locale',
        'subscribersSubscriber.status',
        'subscribersSuppression.reason as suppressed',
      ])
      .where('subscribersSubscriber.id', '=', row.subscriberId)
      .executeTakeFirst()
    if (!subscriber || subscriber.status !== 'confirmed' || subscriber.suppressed) {
      await record({
        status: 'skipped',
        detail: !subscriber ? 'deleted' : (subscriber.suppressed ?? subscriber.status),
      })
      continue
    }

    const token = await services.subscribersLinks.sign(subscriber)
    const unsubscribeUrl = withToken(settings.unsubscribeUrl, token)
    const locale = pickLocale(asset, subscriber.locale)
    let rendered
    try {
      rendered = renderBroadcast(emails, broadcast.templateName, locale, {
        name: subscriber.name ?? '',
        unsubscribeUrl,
      })
    } catch (error) {
      logger.error(`Broadcast ${broadcastId}: the template failed to render: ${scrubbed(error)}`)
      await release()
      await halt(kysely, broadcastId, 'template-error')
      return
    }
    if (rendered.hash !== asset.hashes[locale]?.contentHash) {
      await release()
      await halt(kysely, broadcastId, 'template-changed')
      return
    }
    if (rendered.problems.length) {
      logger.error(`Broadcast ${broadcastId}: ${rendered.problems.join(', ')}`)
      await release()
      await halt(kysely, broadcastId, 'template-error')
      return
    }

    let messageId: string | undefined
    try {
      const result = await emailService.send({
        to: subscriber.email,
        ...(settings.from && { from: settings.from }),
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        headers: {
          ...unsubscribeHeaders(unsubscribeUrl, settings.oneClickUrl && withToken(settings.oneClickUrl, token)),
          // Stable for this recipient of this broadcast: an email service can hand it
          // to a provider that deduplicates on an idempotency key.
          'X-Subscribers-Send-Id': row.id,
        },
      })
      messageId = result.messageId
    } catch (error) {
      await record({ status: 'failed', detail: scrubbed(error) })
      if (++failures >= MAX_CONSECUTIVE_FAILURES) {
        await halt(kysely, broadcastId, 'provider-errors')
        return
      }
      continue
    }
    // Outside the try: failing to record a sent email must not mark it as failed.
    failures = 0
    await record({ status: 'sent', sentAt: new Date().toISOString(), messageId: messageId ?? null, detail: null })
  }
}

/** Marks a broadcast sent once nobody is left pending. */
export const completeBroadcast = async (kysely: Kysely<SubscribersDatabase>, broadcastId: string) => {
  await kysely
    .updateTable('subscribersBroadcast')
    .set({ status: 'sent', completedAt: new Date().toISOString() })
    .where('id', '=', broadcastId)
    .where('status', 'in', ['queued', 'sending'])
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom('subscribersSend')
            .select('subscribersSend.id')
            .where('subscribersSend.broadcastId', '=', broadcastId)
            .where('subscribersSend.status', '=', 'pending')
        )
      )
    )
    .execute()
  return (await statusOf(kysely, broadcastId)) ?? 'halted'
}
