import { defineTables } from '@pikku/core/db'

/**
 * The tables this addon ships. `pikku all` publishes the declaration and the
 * consumer's `pikku db generate` creates the tables in its own migrations.
 * Every name carries the prefix the consumer wires the addon under
 * (`subscribers_`).
 *
 * Instants are UTC ISO-8601 text with a fixed `.sssZ` shape, so string order is
 * time order on every engine.
 */
export const tables = defineTables({
  subscribersSubscriber: {
    columns: {
      id: { type: 'key', primaryKey: true },
      email: { type: 'key', required: true, unique: true, security: 'pii', format: 'email', maxLength: 254 },
      appUserId: { type: 'key', index: true, maxLength: 200 },
      name: { type: 'text', security: 'pii', maxLength: 200 },
      locale: { type: 'text', maxLength: 35 },
      status: { type: 'key', required: true, index: true, enum: ['pending', 'confirmed', 'unsubscribed'] },
      consentAt: { type: 'text' },
      consentSource: { type: 'text', maxLength: 100 },
      unsubscribedAt: { type: 'text' },
      createdAt: { type: 'key', required: true, index: true },
      updatedAt: { type: 'text', required: true },
    },
  },
  /** A signup waiting for its emailed link. Each keeps its own token, so one cannot undo another. */
  subscribersSignup: {
    columns: {
      requestId: { type: 'key', primaryKey: true },
      email: { type: 'key', required: true, index: true, security: 'pii', format: 'email', maxLength: 254 },
      name: { type: 'text', security: 'pii', maxLength: 200 },
      locale: { type: 'text', maxLength: 35 },
      source: { type: 'text', required: true, maxLength: 100 },
      listIds: { type: 'text', required: true },
      tokenHash: { type: 'key', unique: true, security: 'secret', form: 'hashed' },
      expiresAt: { type: 'key', required: true, index: true },
      createdAt: { type: 'text', required: true },
    },
  },
  /** How much confirmation email one mailbox has been sent. Keyed by a hash of its canonical address. */
  subscribersSignupLimit: {
    columns: {
      addressKey: { type: 'key', primaryKey: true },
      windowStartedAt: { type: 'key', required: true, index: true },
      sent: { type: 'integer', required: true, default: 0, min: 0 },
      lastSentAt: { type: 'text' },
      lastRequestId: { type: 'text' },
      optedOutAt: { type: 'text' },
    },
  },
  subscribersList: {
    columns: {
      id: { type: 'key', primaryKey: true },
      name: { type: 'key', required: true, unique: true, maxLength: 100 },
      description: { type: 'text', maxLength: 500 },
      isPublic: { type: 'integer', required: true, default: 0, min: 0, max: 1 },
      createdAt: { type: 'text', required: true },
    },
  },
  subscribersTag: {
    columns: {
      id: { type: 'key', primaryKey: true },
      name: { type: 'key', required: true, unique: true, maxLength: 100 },
      createdAt: { type: 'text', required: true },
    },
  },
  subscribersListMember: {
    columns: {
      listId: { references: 'subscribersList.id', required: true, onDelete: 'cascade' },
      subscriberId: { references: 'subscribersSubscriber.id', required: true, onDelete: 'cascade', index: true },
    },
    primaryKey: ['listId', 'subscriberId'],
  },
  subscribersSubscriberTag: {
    columns: {
      tagId: { references: 'subscribersTag.id', required: true, onDelete: 'cascade' },
      subscriberId: { references: 'subscribersSubscriber.id', required: true, onDelete: 'cascade', index: true },
    },
    primaryKey: ['tagId', 'subscriberId'],
  },
  subscribersBroadcast: {
    columns: {
      id: { type: 'key', primaryKey: true },
      templateName: { type: 'text', required: true, maxLength: 200 },
      templateVersion: { type: 'text', required: true },
      listIds: { type: 'text', required: true },
      tagIds: { type: 'text', required: true },
      audienceHash: { type: 'text', required: true },
      sendKey: { type: 'key', required: true, unique: true },
      status: { type: 'text', required: true, enum: ['queued', 'sending', 'sent', 'halted'] },
      haltReason: { type: 'text', enum: ['template-missing', 'template-changed', 'template-error', 'provider-errors', 'owner'] },
      recipientCount: { type: 'integer', required: true, min: 0 },
      createdBy: { type: 'text' },
      createdAt: { type: 'key', required: true, index: true },
      completedAt: { type: 'text' },
    },
  },
  subscribersSend: {
    columns: {
      id: { type: 'key', primaryKey: true },
      broadcastId: { references: 'subscribersBroadcast.id', required: true, onDelete: 'cascade' },
      subscriberId: { type: 'key', required: true },
      batch: { type: 'integer', required: true, min: 0 },
      status: { type: 'key', required: true, enum: ['pending', 'sending', 'sent', 'failed', 'skipped'] },
      detail: { type: 'text', maxLength: 500 },
      messageId: { type: 'text' },
      claimedAt: { type: 'text' },
      sentAt: { type: 'text' },
    },
    unique: [['broadcastId', 'subscriberId']],
    indexes: [{ columns: ['broadcastId', 'status', 'batch'] }],
  },
  subscribersSuppression: {
    columns: {
      email: { type: 'key', primaryKey: true, security: 'pii', maxLength: 254 },
      reason: { type: 'text', required: true, enum: ['bounced', 'complained'] },
      createdAt: { type: 'text', required: true },
    },
  },
})
