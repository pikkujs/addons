import { normalizePath, requireDisplayName, requireLine, requireReference, requireSlug, requireText } from './input.js'

export interface WrittenFields {
  language?: string
  slug?: string
  title?: string
  body?: string
  summary?: string | null
  coverImage?: string | null
  authorId?: string
  authorName?: string | null
  originalPath?: string | null
  commentsEnabled?: boolean
  commentsModerated?: boolean
}

/** Checks a value that was given, and passes `null` (clear) and `undefined` (keep) through. */
const optional = (value: string | null | undefined, check: (value: string) => string): string | null | undefined =>
  typeof value === 'string' ? check(value) : value

/**
 * The columns a create or update writes, each checked and in its stored
 * spelling. A field that was not given is `undefined`, which Kysely leaves out
 * of the statement; `null` clears the column.
 */
export const postColumns = (data: WrittenFields) => ({
  language: data.language,
  slug: data.slug === undefined ? undefined : requireSlug(data.slug),
  title: data.title === undefined ? undefined : requireLine(data.title, 'title'),
  body: data.body === undefined ? undefined : requireText(data.body, 'body'),
  summary: optional(data.summary, (value) => requireText(value, 'summary')),
  coverImage: optional(data.coverImage, (value) => requireReference(value, 'coverImage')),
  authorId: data.authorId === undefined ? undefined : requireLine(data.authorId, 'authorId'),
  authorName: optional(data.authorName, (value) => requireDisplayName(value, 'authorName')),
  originalPath: optional(data.originalPath, normalizePath),
  commentsEnabled: data.commentsEnabled === undefined ? undefined : Number(data.commentsEnabled),
  commentsModerated: data.commentsModerated === undefined ? undefined : Number(data.commentsModerated),
})
