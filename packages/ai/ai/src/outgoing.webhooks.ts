import { defineOutgoingWebhook } from '@pikku/core/webhook'
import { z } from 'zod'
import { identifier } from './catalog.js'
import { positive } from './database/contracts.js'
import { UsageEventSchema } from './database/usage-event.js'

/** Sign the timestamp, key and subscription together with the unmodified feed event. */
export const UsageEnvelope = z.strictObject({
  sentAt: positive,
  signingKeyId: identifier,
  subscriptionId: identifier,
  event: UsageEventSchema,
})
export const usageSettled = defineOutgoingWebhook({
  event: 'usage.settled',
  title: 'Measured AI usage',
  payload: UsageEnvelope,
})
export const usageUnresolved = defineOutgoingWebhook({
  event: 'usage.unresolved',
  title: 'Unresolved AI attempt',
  payload: UsageEnvelope,
})
export const usageAdjusted = defineOutgoingWebhook({
  event: 'usage.adjusted',
  title: 'AI usage correction',
  payload: UsageEnvelope,
})
export const usageWrittenOff = defineOutgoingWebhook({
  event: 'usage.written_off',
  title: 'AI attempt written off',
  payload: UsageEnvelope,
})
