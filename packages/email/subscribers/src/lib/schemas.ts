import { z } from 'zod'

export const MAX_LISTS = 50
export const MAX_TAGS = 50
export const MAX_RECIPIENTS = 10_000
export const BATCH_SIZE = 50

/** One address only: no spaces, control characters, separators or angle brackets. */
export const email = z
  .string()
  .min(3)
  .max(254)
  .regex(/^[^\s\u0000-\u001f\u007f<>()\[\]\\,;:"@]+@[^\s\u0000-\u001f\u007f<>()\[\]\\,;:"@]+\.[^\s\u0000-\u001f\u007f<>()\[\]\\,;:"@.]+$/)

/** No control characters, so no line breaks, no angle brackets, and no `=`, which an unquoted attribute would take for another one. */
export const personName = z
  .string()
  .max(200)
  .regex(/^[^\u0000-\u001f\u007f\u2028\u2029<>=]*$/)

export const locale = z
  .string()
  .max(35)
  .regex(/^[A-Za-z]{2,3}([_-][A-Za-z0-9]{2,8}){0,3}$/)

export const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/)

export const label = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[^\u0000-\u001f\u007f\u2028\u2029<>]*$/)

export const source = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[^\u0000-\u001f\u007f\u2028\u2029<>]*$/)

export const listIds = z.array(id).max(MAX_LISTS)
export const tagIds = z.array(id).max(MAX_TAGS)

export const templateName = z.string().min(1).max(200).regex(/^[A-Za-z0-9_./-]+$/)
export const hash = z.string().regex(/^[a-f0-9]{64}$/)

export const subscriberStatus = z.enum(['pending', 'confirmed', 'unsubscribed'])
export const failureReason = z.enum(['bounced', 'complained'])

export const Ok = z.object({ ok: z.boolean() })
