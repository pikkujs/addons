import { z } from 'zod'
import { DisplayName, Id, Language, Offset, Page, Slug, Tag, limit } from './schemas.js'

export const Status = z.enum(['draft', 'scheduled', 'published'])

const PublicSummary = z.object({
  id: z.string(),
  language: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  coverImage: z.string().nullable(),
  authorName: z.string().nullable(),
  tags: z.array(z.string()),
  publishedAt: z.string(),
  originalPath: z.string().nullable(),
  commentsEnabled: z.boolean(),
})

export const PublicPostOutput = PublicSummary.extend({
  body: z.string().describe('Markdown as written. Sanitise the HTML you render from it'),
  updatedAt: z.string(),
})

export const ListPublishedPostsInput = z.object({
  tag: Tag.optional(),
  language: Language.optional(),
  author: DisplayName.optional().describe('Only posts with exactly this author name'),
  limit: limit(50, 10),
  offset: Offset,
})

export const ListPublishedPostsOutput = z.object({ posts: z.array(PublicSummary), ...Page })

export const GetPublishedPostInput = z.object({
  slug: Slug.optional().describe('Give a slug with its language, or an originalPath'),
  language: Language.optional(),
  originalPath: z.string().min(1).max(2048).optional().describe('The path the post had before, e.g. /post/old-name'),
})

export const ListTagsInput = z.object({
  language: Language.optional(),
  limit: limit(500, 100),
  offset: Offset,
})

export const ListTagsOutput = z.object({
  tags: z.array(z.object({ tag: z.string(), count: z.number().describe('Public posts with this tag') })),
  ...Page,
})

const Fields = {
  language: Language,
  slug: Slug,
  title: z.string().regex(/\S/, 'Required').max(200),
  body: z.string().max(200_000).describe('Markdown'),
  summary: z.string().max(1000).nullable().describe('Plain text'),
  coverImage: z.string().min(1).max(2048).nullable().describe('An http(s) URL or an asset reference. Nothing is uploaded'),
  authorName: DisplayName.nullable().describe('The public byline. It cannot contain @'),
  originalPath: z.string().min(1).max(2048).nullable().describe('The path the post had on the old site, at most 255 characters once decoded'),
  tags: z.array(Tag).max(20).describe('Stored lower-case and without duplicates'),
  commentsEnabled: z.boolean(),
  commentsModerated: z.boolean().describe('Hold new comments until a moderator approves them'),
}

const AuthorId = z.string().min(1).max(200).describe("The application's user id of the author")

export const CreatePostInput = z.object({
  language: Fields.language,
  slug: Fields.slug,
  title: Fields.title,
  body: Fields.body,
  summary: Fields.summary.optional(),
  coverImage: Fields.coverImage.optional(),
  authorId: AuthorId.optional().describe("The application's user id of the author. Defaults to the session's user"),
  authorName: Fields.authorName.optional(),
  originalPath: Fields.originalPath.optional(),
  tags: Fields.tags.optional(),
  commentsEnabled: Fields.commentsEnabled.optional().describe('Defaults to false'),
  commentsModerated: Fields.commentsModerated.optional().describe('Defaults to true'),
})

/** A field left out keeps its value; `null` clears one that can be empty. */
export const UpdatePostInput = z.object({
  id: Id,
  language: Fields.language.optional(),
  slug: Fields.slug.optional(),
  title: Fields.title.optional(),
  body: Fields.body.optional(),
  summary: Fields.summary.optional(),
  coverImage: Fields.coverImage.optional(),
  authorId: AuthorId.optional(),
  authorName: Fields.authorName.optional(),
  originalPath: Fields.originalPath.optional(),
  tags: Fields.tags.optional(),
  commentsEnabled: Fields.commentsEnabled.optional(),
  commentsModerated: Fields.commentsModerated.optional(),
})

export const PublishPostInput = z.object({
  id: Id,
  publishedAt: z.iso
    .datetime()
    .optional()
    .describe('A UTC instant. In the future it schedules the post; in the past it back-dates it. Left out, a public post keeps its date and any other is published now'),
})

const PostFields = {
  id: z.string(),
  language: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  coverImage: z.string().nullable(),
  authorId: z.string(),
  authorName: z.string().nullable(),
  tags: z.array(z.string()),
  status: Status.describe('A scheduled post whose time has passed reads as published'),
  publishedAt: z.string().nullable(),
  originalPath: z.string().nullable(),
  commentsEnabled: z.boolean(),
  commentsModerated: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
}

export const PostOutput = z.object({ ...PostFields, body: z.string() })

export const ListAllPostsInput = z.object({
  status: Status.optional(),
  language: Language.optional(),
  tag: Tag.optional(),
  authorId: AuthorId.optional(),
  limit: limit(100, 20),
  offset: Offset,
})

export const ListAllPostsOutput = z.object({ posts: z.array(z.object(PostFields)), ...Page })
