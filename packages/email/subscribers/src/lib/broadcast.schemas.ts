import { z } from 'zod'
import { hash, id, listIds, locale, personName, tagIds, templateName } from './schemas.js'

const status = z.enum(['queued', 'sending', 'sent', 'halted'])
const haltReason = z.enum(['template-missing', 'template-changed', 'template-error', 'provider-errors', 'owner'])
const problem = z.object({
  code: z.enum([
    'UNSUPPORTED_VARIABLES',
    'MISSING_SUBJECT',
    'MISSING_UNSUBSCRIBE_LINK',
    'MISSING_UNSUBSCRIBE_TEXT',
    'UNSAFE_NAME',
    'RENDER_FAILED',
  ]),
  values: z.array(z.string()),
})

export const ListTemplatesOutput = z.object({
  templates: z.array(
    z.object({
      name: z.string(),
      version: z.string(),
      /** The subject source, before variables are filled in. */
      subject: z.string(),
      locales: z.array(z.string()),
      problems: z.array(problem),
    })
  ),
})

export const PreviewInput = z.object({
  templateName,
  locale: locale.optional(),
  sampleName: personName.optional(),
  listIds,
  tagIds,
})

export const PreviewOutput = z.object({
  templateName: z.string(),
  templateVersion: z.string(),
  locale: z.string(),
  subject: z.string(),
  html: z.string(),
  text: z.string(),
  recipientCount: z.number(),
  /** The audience has more recipients than one broadcast may. */
  tooManyRecipients: z.boolean(),
  audienceHash: z.string(),
})

export const TestSendInput = z.object({
  templateName,
  templateVersion: hash,
  locale: locale.optional(),
  sampleName: personName.optional(),
})

export const TestSendOutput = z.object({ to: z.string() })

export const SendBroadcastInput = z.object({
  templateName,
  templateVersion: hash.describe('As returned by the preview'),
  listIds,
  tagIds,
  audienceHash: hash.describe('As returned by the preview'),
  confirm: z.literal(true),
})

export const SendBroadcastOutput = z.object({ broadcastId: z.string(), recipientCount: z.number() })

export const HaltBroadcastInput = z.object({ broadcastId: id })

export const ResumeBroadcastInput = z.object({
  broadcastId: id,
  retryFailed: z
    .boolean()
    .optional()
    .describe('Send again to recipients whose send failed. A provider that accepted one anyway delivers it twice.'),
})

const Counts = z.object({
  pending: z.number(),
  sending: z.number(),
  sent: z.number(),
  failed: z.number(),
  skipped: z.number(),
})

const Broadcast = z.object({
  id: z.string(),
  templateName: z.string(),
  templateVersion: z.string(),
  status,
  haltReason: haltReason.nullable(),
  recipientCount: z.number(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
  counts: Counts,
})

export const ListBroadcastsInput = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).max(1_000_000).optional(),
})

export const ListBroadcastsOutput = z.object({ broadcasts: z.array(Broadcast) })

export const GetBroadcastInput = z.object({
  broadcastId: id,
  problemOffset: z.number().int().min(0).max(1_000_000).optional(),
})

export const GetBroadcastOutput = Broadcast.extend({
  listIds: z.array(z.string()),
  tagIds: z.array(z.string()),
  /** Recipients that did not end as sent, at most 100 per call. */
  problems: z.array(
    z.object({
      subscriberId: z.string(),
      email: z.string().nullable(),
      status: z.enum(['sending', 'failed', 'skipped']),
      detail: z.string().nullable(),
    })
  ),
})

export { BroadcastRef } from './internal.schemas.js'
