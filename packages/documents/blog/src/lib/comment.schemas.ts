import { z } from 'zod'
import { DisplayName, Id, Offset, Page, limit } from './schemas.js'

export const CommentStatus = z.enum(['pending', 'approved', 'rejected'])

export const CreateCommentInput = z.object({
  postId: Id,
  name: DisplayName.describe('Shown with the comment. It cannot contain @'),
  email: z.email().max(254).describe('Only the moderator sees it'),
  body: z.string().regex(/\S/, 'Required').max(5000).describe('Plain text'),
})

export const CreateCommentOutput = z.object({
  id: z.string(),
  status: CommentStatus.describe('`pending` until a moderator approves it, unless the post is unmoderated'),
})

export const ListCommentsInput = z.object({
  postId: Id,
  limit: limit(100, 50),
  offset: Offset,
})

export const ListCommentsOutput = z.object({
  comments: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      body: z.string().describe('Plain text as typed. Escape it, never render it as HTML'),
      createdAt: z.string(),
    })
  ),
  ...Page,
})

export const CommentOutput = z.object({
  id: z.string(),
  postId: z.string(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
  status: CommentStatus,
  createdAt: z.string(),
  moderatedAt: z.string().nullable(),
})

export const ListAllCommentsInput = z.object({
  status: CommentStatus.optional().describe('`pending` is the moderation queue'),
  postId: Id.optional(),
  limit: limit(100, 50),
  offset: Offset,
})

export const ListAllCommentsOutput = z.object({ comments: z.array(CommentOutput), ...Page })
