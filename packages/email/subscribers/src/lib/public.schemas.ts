import { z } from 'zod'
import { email, listIds, locale, personName, source } from './schemas.js'

export const SubscribeInput = z.object({
  email,
  name: personName.optional(),
  locale: locale.optional(),
  listIds: listIds.optional().describe('Public lists to join. Any other id is ignored.'),
  source: source.optional().describe('Where consent was given, e.g. footer-form'),
})

export const ConfirmSubscriptionInput = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
})

export const UnsubscribeInput = z.object({
  token: z.string().min(1).max(200),
  'List-Unsubscribe': z.string().max(20).optional().describe('The body a one-click unsubscribe posts'),
})
