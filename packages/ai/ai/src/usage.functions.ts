import { pikkuFunc } from '#pikku/addon/function'
import { ByIdSchema, PageSchema } from './database/contracts.js'
import { canUseGateway, canManageTenant } from './permissions/model.js'
import { EventFilterSchema, EventPageSchema } from './database/feed.js'
import {
  UnresolvedPageSchema,
  ReconcileAttemptSchema,
  ResolutionReceiptSchema,
} from './database/recovery.js'
import { UsageEventSchema } from './database/usage-event.js'

export const listUsageEvents = pikkuFunc({
  description: 'Read authorized events through a fixed ledger watermark.',
  input: EventFilterSchema,
  output: EventPageSchema,
  auth: true,
  scopes: ['gateway:usage:export'],

  readonly: true,
  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listUsageEvents(input),
})

export const getUsageEvent = pikkuFunc({
  description: 'Read a single immutable usage event.',
  input: ByIdSchema,
  output: UsageEventSchema,
  auth: true,
  scopes: ['gateway:usage:export'],

  readonly: true,
  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getUsageEvent(input),
})

export const listUnresolvedAttempts = pikkuFunc({
  description: 'Review attempts awaiting verified provider evidence.',
  input: PageSchema,
  output: UnresolvedPageSchema,
  auth: true,
  scopes: ['gateway:usage:reconcile'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listUnresolvedAttempts(input),
})

export const reconcileAttempt = pikkuFunc({
  description:
    'Settle, adjust or write off an attempt against evidence and a revision.',
  input: ReconcileAttemptSchema,
  output: ResolutionReceiptSchema,
  auth: true,
  scopes: ['gateway:usage:reconcile'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).reconcileAttempt(input),
})
