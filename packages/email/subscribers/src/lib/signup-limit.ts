import type { Kysely } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'
import { sha256Hex } from './crypto.js'

/** Confirmation emails one mailbox gets in a day. */
export const CONFIRM_DAILY_CAP = 3
/** The wait after the first and after the second email of a day. */
export const CONFIRM_BACKOFF_MINUTES = [5, 60] as const
/** A mailbox that unsubscribed is sent at most one confirmation in this long. */
export const OPTED_OUT_DAYS = 7

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const GMAIL = ['gmail.com', 'googlemail.com']

/**
 * The mailbox an address most likely reaches: without a `+tag`, and for Gmail
 * without dots. It counts email sent and nothing else: two subscribers whose
 * addresses share it stay two subscribers.
 */
export const canonicalAddress = (email: string): string => {
  const at = email.lastIndexOf('@')
  const domain = email.slice(at + 1).toLowerCase()
  let local = email.slice(0, at).toLowerCase()
  local = local.split('+')[0] || local
  return GMAIL.includes(domain) ? `${local.replaceAll('.', '')}@gmail.com` : `${local}@${domain}`
}

const addressKey = (email: string): Promise<string> => sha256Hex(canonicalAddress(email))

const before = (now: Date, milliseconds: number): string => new Date(now.getTime() - milliseconds).toISOString()

/**
 * Takes one confirmation email out of the mailbox's allowance, or refuses. One
 * conditional update decides, so concurrent signups cannot both take the last
 * one, and the same request asking again is not counted twice.
 */
export const claimConfirmation = async (
  kysely: Kysely<SubscribersDatabase>,
  email: string,
  requestId: string,
  now = new Date()
): Promise<boolean> => {
  const key = await addressKey(email)
  const stamp = now.toISOString()
  await kysely
    .insertInto('subscribersSignupLimit')
    .values({ addressKey: key, windowStartedAt: stamp, sent: 0 })
    .onConflict((conflict) => conflict.column('addressKey').doNothing())
    .execute()

  const dayAgo = before(now, DAY)
  const waited = (minutes: number) => before(now, minutes * MINUTE)
  const claimed = await kysely
    .updateTable('subscribersSignupLimit')
    .set((eb) => ({
      sent: eb
        .case()
        .when('lastRequestId', '=', requestId)
        .then(eb.ref('sent'))
        .when('windowStartedAt', '<', dayAgo)
        .then(eb.lit(1))
        .else(eb('sent', '+', eb.lit(1)))
        .end()
        .$castTo<number>(),
      windowStartedAt: eb
        .case()
        .when('lastRequestId', '=', requestId)
        .then(eb.ref('windowStartedAt'))
        .when('windowStartedAt', '<', dayAgo)
        .then(stamp)
        .else(eb.ref('windowStartedAt'))
        .end()
        .$castTo<string>(),
      lastSentAt: stamp,
      lastRequestId: requestId,
    }))
    .where('addressKey', '=', key)
    .where((eb) =>
      eb.or([
        eb('lastRequestId', '=', requestId),
        eb.and([
          // After an unsubscribe: one request gets through, then one a week.
          eb.or([
            eb('optedOutAt', 'is', null),
            eb('lastSentAt', 'is', null),
            eb('lastSentAt', '<', eb.ref('optedOutAt')),
            eb('lastSentAt', '<', before(now, OPTED_OUT_DAYS * DAY)),
          ]),
          eb.or([
            eb('lastSentAt', 'is', null),
            eb.and([eb('windowStartedAt', '<', dayAgo), eb('lastSentAt', '<', waited(CONFIRM_BACKOFF_MINUTES[0]))]),
            eb.and([eb('sent', '=', 1), eb('lastSentAt', '<', waited(CONFIRM_BACKOFF_MINUTES[0]))]),
            eb.and([eb('sent', '=', 2), eb('lastSentAt', '<', waited(CONFIRM_BACKOFF_MINUTES[1]))]),
          ]),
          // Holds whatever the waits say.
          eb.or([eb('sent', '<', CONFIRM_DAILY_CAP), eb('windowStartedAt', '<', dayAgo)]),
        ]),
      ])
    )
    .executeTakeFirst()
  return !!claimed.numUpdatedRows
}

/**
 * After a failed send: the next signup need not wait. The email still counts
 * towards the day, since a provider can accept one and then report an error.
 */
export const liftWait = async (kysely: Kysely<SubscribersDatabase>, email: string, requestId: string) => {
  await kysely
    .updateTable('subscribersSignupLimit')
    .set({ lastSentAt: null })
    .where('addressKey', '=', await addressKey(email))
    .where('lastRequestId', '=', requestId)
    .execute()
}

export const markOptedOut = async (kysely: Kysely<SubscribersDatabase>, email: string) => {
  const now = new Date().toISOString()
  await kysely
    .insertInto('subscribersSignupLimit')
    .values({ addressKey: await addressKey(email), windowStartedAt: now, sent: 0, optedOutAt: now })
    .onConflict((conflict) =>
      // The first unsubscribe counts: repeating the click earns no further email.
      conflict.column('addressKey').doUpdateSet((eb) => ({
        optedOutAt: eb.fn.coalesce('subscribersSignupLimit.optedOutAt', eb.val(now)),
      }))
    )
    .execute()
}

export const clearOptedOut = async (kysely: Kysely<SubscribersDatabase>, email: string) => {
  await kysely
    .updateTable('subscribersSignupLimit')
    .set({ optedOutAt: null })
    .where('addressKey', '=', await addressKey(email))
    .execute()
}

/** Forgets allowances older than a day. An unsubscribed mailbox's is kept. */
export const purgeLimits = async (kysely: Kysely<SubscribersDatabase>, now = new Date()) => {
  const dayAgo = before(now, DAY)
  await kysely
    .deleteFrom('subscribersSignupLimit')
    .where('optedOutAt', 'is', null)
    .where('windowStartedAt', '<', dayAgo)
    .where((eb) => eb.or([eb('lastSentAt', 'is', null), eb('lastSentAt', '<', dayAgo)]))
    .execute()
}
