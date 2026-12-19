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
import { purgeExpired, signupExpiry } from './purge.js'
import { scrubbed } from './scrub.js'
import { claimConfirmation, liftWait } from './signup-limit.js'

/** Stale pending subscribers each signup clears away. */
const PURGE_PER_SIGNUP = 100

export type ConfirmationServices = Pick<
  SingletonServices,
  'kysely' | 'variables' | 'emailService' | 'subscribersEmails'
>

export interface SignupData {
  email: string
  name?: string
  locale?: string
  listIds: string[]
  source: string
}

/**
 * Stores what a signup asked for and returns the id its workflow carries, so no
 * address or name enters the workflow store. The same for every address.
 */
export const storeSignup = async (
  { kysely }: Pick<SingletonServices, 'kysely'>,
  data: SignupData
): Promise<string> => {
  const requestId = crypto.randomUUID()
  const now = new Date()
  await kysely
    .insertInto('subscribersSignup')
    .values({
      requestId,
      email: requireEmail(data.email),
      name: data.name === undefined ? null : requireName(data.name) || null,
      locale: data.locale ?? null,
      source: data.source,
      listIds: JSON.stringify(unique(data.listIds)),
      tokenHash: null,
      expiresAt: signupExpiry(now),
      createdAt: now.toISOString(),
    })
    .execute()
  return requestId
}

/**
 * Says whether a stored signup is due a confirmation email, and records its
 * subscriber if so. One that is not due is dropped: its address is suppressed or
 * has had its allowance. Nothing about an existing subscriber, and no other
 * outstanding signup, changes.
 */
export const recordSignup = async (
  { kysely }: Pick<SingletonServices, 'kysely'>,
  requestId: string
): Promise<boolean> => {
  await purgeExpired(kysely, PURGE_PER_SIGNUP)
  return await kysely.transaction().execute(async (trx) => {
    const signup = await trx
      .selectFrom('subscribersSignup')
      .selectAll()
      .where('requestId', '=', requestId)
      .executeTakeFirst()
    if (!signup) return false

    const suppressed = await trx
      .selectFrom('subscribersSuppression')
      .select('email')
      .where('email', '=', signup.email)
      .executeTakeFirst()
    if (suppressed || !(await claimConfirmation(trx, signup.email, requestId))) {
      await trx.deleteFrom('subscribersSignup').where('requestId', '=', requestId).execute()
      return false
    }

    const stamp = new Date().toISOString()
    await trx
      .insertInto('subscribersSubscriber')
      .values({
        id: crypto.randomUUID(),
        email: signup.email,
        appUserId: null,
        name: signup.name,
        locale: signup.locale,
        status: 'pending',
        createdAt: stamp,
        updatedAt: stamp,
      })
      .onConflict((conflict) => conflict.column('email').doNothing())
      .execute()
    return true
  })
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
  requestId: string
): Promise<boolean> => {
  const { kysely } = services
  const { emails, emailService, confirmPage, from, asset } = await requireConfirmationSetup(services)

  // Confirming, unsubscribing and erasing all drop the signup: its email is then not wanted.
  const signup = await kysely
    .selectFrom('subscribersSignup')
    .select(['email', 'locale'])
    .where('requestId', '=', requestId)
    .executeTakeFirst()
  if (!signup) return false

  const token = randomToken()
  const stored = await kysely
    .updateTable('subscribersSignup')
    .set({ tokenHash: await sha256Hex(token), expiresAt: signupExpiry() })
    .where('requestId', '=', requestId)
    .executeTakeFirst()
  if (!stored.numUpdatedRows) return false

  const confirmUrl = withToken(confirmPage, token)
  try {
    // The name is left out on purpose: anyone can sign any address up, and
    // text they choose must not reach that inbox.
    const rendered = emails.render({
      name: CONFIRM_TEMPLATE,
      locale: pickLocale(asset, signup.locale),
      data: { confirmUrl },
    })
    if (!hasLink(rendered.html, confirmUrl)) {
      throw new InternalServerError(`The email template ${CONFIRM_TEMPLATE} has no link to {{confirmUrl}}`)
    }
    await emailService.send({
      to: signup.email,
      ...(from && { from }),
      subject: rendered.subject.replace(/[\r\n]+/g, ' ').trim(),
      html: rendered.html,
      ...(rendered.text && { text: rendered.text }),
    })
  } catch (error) {
    await liftWait(kysely, signup.email, requestId)
    // The workflow stores and logs what is thrown here.
    throw new InternalServerError(`The confirmation email was not sent: ${scrubbed(error)}`)
  }
  return true
}
