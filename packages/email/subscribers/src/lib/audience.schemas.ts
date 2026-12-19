import { z } from 'zod'
import {
  email,
  failureReason,
  id,
  label,
  listIds,
  locale,
  personName,
  source,
  subscriberStatus,
  tagIds,
} from './schemas.js'

export const ListSubscribersInput = z.object({
  status: subscriberStatus.optional(),
  listId: id.optional(),
  tagId: id.optional(),
  email: email.optional(),
  limit: z.number().int().min(1).max(200).optional(),
  offset: z.number().int().min(0).max(1_000_000).optional(),
})

export const Subscriber = z.object({
  id: z.string(),
  email: z.string(),
  appUserId: z.string().nullable(),
  name: z.string().nullable(),
  locale: z.string().nullable(),
  status: subscriberStatus,
  consentAt: z.string().nullable(),
  consentSource: z.string().nullable(),
  unsubscribedAt: z.string().nullable(),
  createdAt: z.string(),
  suppressed: failureReason.nullable(),
  listIds: z.array(z.string()),
  tagIds: z.array(z.string()),
})

export const ListSubscribersOutput = z.object({ subscribers: z.array(Subscriber), total: z.number() })

export const AddSubscriberInput = z.object({
  email,
  name: personName.optional(),
  locale: locale.optional(),
  listIds: listIds.optional(),
  source: source.describe('How this person asked to be added'),
})

export const UpdateSubscriberInput = z.object({
  id,
  name: personName.nullable().optional(),
  locale: locale.nullable().optional(),
  appUserId: z.string().min(1).max(200).nullable().optional().describe('The app account this subscriber is'),
  listIds: listIds.optional().describe('Replaces the lists'),
  tagIds: tagIds.optional().describe('Replaces the tags'),
})

export const LiftSuppressionInput = z.object({ email })

export const IdInput = z.object({ id })

export const SaveListInput = z.object({
  id: id.optional(),
  name: label,
  description: z.string().max(500).optional(),
  isPublic: z.boolean().optional().describe('Whether the public signup may add to this list'),
})

export const SaveTagInput = z.object({ id: id.optional(), name: label })

export const SavedOutput = z.object({ id: z.string() })

export const ListListsOutput = z.object({
  lists: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().nullable(),
      isPublic: z.boolean(),
      members: z.number(),
    })
  ),
})

export const ListTagsOutput = z.object({
  tags: z.array(z.object({ id: z.string(), name: z.string(), members: z.number() })),
})
