import { InternalServerError } from '@pikku/core/errors'
import type { SingletonServices } from '../../types/application-types.d.js'
import {
  optionalAddress,
  requireEmails,
  requireEmailService,
  requirePageUrl,
  SENDER_PATTERN,
  withToken,
} from './config.js'
import { randomToken, sha256Hex } from './crypto.js'
import { CONFIRM_TEMPLATE, hasLink, pickLocale } from './email-templates.js'
import { requireEmail, requireName, unique } from './input.js'

export const CONFIRM_TOKEN_HOURS = 48
/** One address is sent at most one confirmation in this long, however often it is signed up. */
export const CONFIRM_COOLDOWN_MINUTES = 5

export type ConfirmationServices = Pick<
  SingletonServices,
  'kysely' | 'variables' | 'emailService' | 'subscribersEmails'
>

export interface SignupData {
  requestId: string
  email: string
  name?: string
  locale?: string
  listIds: string[]
  source: string
}

/**
 * Records a signup and says whether a confirmation email is due. Nothing about a
 * subscriber who already exists changes until the emailed token comes back. A
 * suppressed address, or one asked for within the cooldown, is due nothing.
 */
export const recordSignup = async ({ kysely }: Pick<SingletonServices, 'kysely'>, data: SignupData): Promise<boolean> => {
  const address = requireEmail(data.email)
  const name = data.name === undefined ? null : requireName(data.name) || null

  const suppressed = await kysely
    .selectFrom('subscribersSuppression')
    .select('email')
    .where('email', '=', address)
    .executeTakeFirst()
  if (suppressed) return false

  const now = new Date()
  const stamp = now.toISOString()
  await kysely
    .insertInto('subscribersSubscriber')
    .values({
      id: crypto.randomUUID(),
      email: address,
      appUserId: null,
      name,
      locale: data.locale ?? null,
      status: 'pending',
      createdAt: stamp,
      updatedAt: stamp,
    })
    .onConflict((conflict) => conflict.column('email').doNothing())
    .execute()

  // One conditional update decides which request gets the email. A retry of the same request passes it again.
  const cooledDown = new Date(now.getTime() - CONFIRM_COOLDOWN_MINUTES * 60_000).toISOString()
  const claimed = await kysely
    .updateTable('subscribersSubscriber')
    .set({
      confirmTokenHash: null,
      confirmExpiresAt: null,
      confirmRequestedAt: stamp,
      confirmRequestId: data.requestId,
      pendingName: name,
      pendingLocale: data.locale ?? null,
      pendingSource: data.source,
      pendingListIds: JSON.stringify(unique(data.listIds)),
      updatedAt: stamp,
    })
    .where('email', '=', address)
    .where((eb) =>
      eb.or([
        eb('confirmRequestedAt', 'is', null),
        eb('confirmRequestedAt', '<', cooledDown),
        eb('confirmRequestId', '=', data.requestId),
      ])
    )
    .executeTakeFirst()
  return !!claimed.numUpdatedRows
}

/** What a confirmation email needs from the application, none of it depending on who signs up. */
export const requireConfirmationSetup = async (services: Omit<ConfirmationServices, 'kysely'>) => {
  const emails = requireEmails(services)
  const emailService = requireEmailService(services)
  const confirmPage = await requirePageUrl(services, 'SUBSCRIBERS_CONFIRM_URL')
  const from = await optionalAddress(services, 'SUBSCRIBERS_FROM', SENDER_PATTERN)
  const asset = Object.hasOwn(emails.templates, CONFIRM_TEMPLATE) ? emails.templates[CONFIRM_TEMPLATE] : undefined
  if (!asset) throw new InternalServerError(`The email template ${CONFIRM_TEMPLATE} does not exist`)
  return { emails, emailService, confirmPage, from, asset }
}

/**
 * Creates the token, stores its hash and emails it. The token is never returned,
 * so it is in no workflow state. A retry mails a new one, and only the latest works.
 */
export const mailConfirmation = async (
  services: ConfirmationServices,
  data: { requestId: string; email: string; locale?: string }
): Promise<boolean> => {
  const { kysely } = services
  const { emails, emailService, confirmPage, from, asset } = await requireConfirmationSetup(services)

  const address = requireEmail(data.email)
  const token = randomToken()
  const stored = await kysely
    .updateTable('subscribersSubscriber')
    .set({
      confirmTokenHash: await sha256Hex(token),
      confirmExpiresAt: new Date(Date.now() + CONFIRM_TOKEN_HOURS * 3_600_000).toISOString(),
    })
    .where('email', '=', address)
    .where('confirmRequestId', '=', data.requestId)
    .executeTakeFirst()
  // A newer request, a confirmation or an unsubscribe has replaced this one.
  if (!stored.numUpdatedRows) return false

  const confirmUrl = withToken(confirmPage, token)
  try {
    // The name is left out on purpose: anyone can sign any address up, and
    // text they choose must not reach that inbox.
    const rendered = emails.render({
      name: CONFIRM_TEMPLATE,
      locale: pickLocale(asset, data.locale),
      data: { confirmUrl },
    })
    if (!hasLink(rendered.html, confirmUrl)) {
      throw new InternalServerError(`The email template ${CONFIRM_TEMPLATE} has no link to {{confirmUrl}}`)
    }
    await emailService.send({
      to: address,
      ...(from && { from }),
      subject: rendered.subject.replace(/[\r\n]+/g, ' ').trim(),
      html: rendered.html,
      ...(rendered.text && { text: rendered.text }),
    })
  } catch (error) {
    // Nothing went out, so the next signup need not wait.
    await kysely
      .updateTable('subscribersSubscriber')
      .set({ confirmRequestedAt: null })
      .where('email', '=', address)
      .where('confirmRequestId', '=', data.requestId)
      .execute()
    throw error
  }
  return true
}
