import { z } from 'zod'
import { email, failureReason, id, MAX_RECIPIENTS, BATCH_SIZE, Ok } from './schemas.js'

/** All a signup's workflow carries: no address and no name. */
export const ConfirmationRequest = z.object({ requestId: id })

export const SignupResult = z.object({ due: z.boolean() })

export const MailConfirmationInput = z.object({ requestId: id, due: z.boolean() })

export const ConfirmationResult = z.object({ sent: z.boolean() })

export const SendBroadcastWorkflowInput = z.object({
  broadcastId: id,
  batches: z.array(z.number().int().min(0)).max(Math.ceil(MAX_RECIPIENTS / BATCH_SIZE)),
})

export const BatchInput = z.object({ broadcastId: id, batch: z.number().int().min(0) })

export const BroadcastRef = z.object({ broadcastId: id })

export const BroadcastState = z.object({ status: z.enum(['queued', 'sending', 'sent', 'halted']) })

export const DeliveryFailureInput = z.object({ email, reason: failureReason })

export const PurgeInput = z.object({})

export const PurgeResult = z.object({ removed: z.number() })

export { Ok }
