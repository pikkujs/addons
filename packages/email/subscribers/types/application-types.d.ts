import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { Kysely } from 'kysely'
import type { SubscribersEmails } from '../src/lib/email-templates.js'
import type { UnsubscribeLinks } from '../src/lib/unsubscribe-token.js'

export type { SubscribersEmails, BroadcastTemplateAsset, RenderedBroadcast } from '../src/lib/email-templates.js'

/**
 * The tables declared in `db/tables.ts`, as functions query them.
 *
 * Instants are UTC ISO-8601 strings with a fixed `.sssZ` shape, so string order
 * is time order. `isPublic` is 0 or 1.
 */
export interface SubscribersDatabase {
  subscribersSubscriber: {
    id: string
    /** Lower case. */
    email: string
    /** Set only by an owner function. A matching email address links nothing. */
    appUserId: string | null
    name: string | null
    locale: string | null
    status: 'pending' | 'confirmed' | 'unsubscribed'
    consentAt: string | null
    consentSource: string | null
    unsubscribedAt: string | null
    createdAt: string
    updatedAt: string
  }
  /** A signup waiting for its emailed link. Purged once it expires. */
  subscribersSignup: {
    requestId: string
    email: string
    name: string | null
    locale: string | null
    source: string
    /** JSON array of list ids. */
    listIds: string
    /** SHA-256 of the confirmation token, once one is mailed. The token itself is never stored. */
    tokenHash: string | null
    expiresAt: string
    createdAt: string
  }
  /** Confirmation emails per mailbox. Only for limiting: it identifies no subscriber. */
  subscribersSignupLimit: {
    /** SHA-256 of the canonical address. */
    addressKey: string
    windowStartedAt: string
    /** Confirmation emails in the window. */
    sent: number
    lastSentAt: string | null
    lastRequestId: string | null
    /** Set while the mailbox has unsubscribed and not confirmed since. */
    optedOutAt: string | null
  }
  subscribersList: {
    id: string
    name: string
    description: string | null
    /** Whether the public signup may add to this list. */
    isPublic: number
    createdAt: string
  }
  subscribersTag: {
    id: string
    name: string
    createdAt: string
  }
  subscribersListMember: {
    listId: string
    subscriberId: string
  }
  subscribersSubscriberTag: {
    tagId: string
    subscriberId: string
  }
  subscribersBroadcast: {
    id: string
    templateName: string
    /** Hash of the deployed content of the template in every locale. */
    templateVersion: string
    /** JSON array of list ids. */
    listIds: string
    /** JSON array of tag ids. */
    tagIds: string
    audienceHash: string
    /** Unique per template version and audience selection. */
    sendKey: string
    status: 'queued' | 'sending' | 'sent' | 'halted'
    haltReason: 'template-missing' | 'template-changed' | 'template-error' | 'provider-errors' | 'owner' | null
    recipientCount: number
    createdBy: string | null
    createdAt: string
    completedAt: string | null
  }
  /** One recipient of one broadcast. `sending` means claimed, with no recorded outcome. */
  subscribersSend: {
    id: string
    broadcastId: string
    subscriberId: string
    batch: number
    status: 'pending' | 'sending' | 'sent' | 'failed' | 'skipped'
    detail: string | null
    messageId: string | null
    claimedAt: string | null
    sentAt: string | null
  }
  subscribersSuppression: {
    email: string
    reason: 'bounced' | 'complained'
    createdAt: string
  }
}

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {}

export interface SingletonServices extends CoreSingletonServices<Config> {
  kysely: Kysely<SubscribersDatabase>
  /** The application's compiled email templates and their renderer. */
  subscribersEmails?: SubscribersEmails
  /** Built by the addon from the `SUBSCRIBERS_LINK_SECRET` it declares. */
  subscribersLinks: UnsubscribeLinks
}

export interface Services extends CoreServices<SingletonServices> {}
