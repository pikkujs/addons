import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { Kysely } from 'kysely'

/**
 * The tables declared in `db/tables.ts`, as functions query them.
 *
 * Instants (`publishedAt`, `createdAt`, `updatedAt`, `moderatedAt`) are UTC
 * ISO-8601 strings with a fixed `.sssZ` shape, so string order is time order.
 * Flags are 0 or 1.
 */
export interface BlogDatabase {
  blogPost: {
    id: string
    /** Lower-case language tag, e.g. `en` or `pt-br`. */
    language: string
    /** Unique per language. */
    slug: string
    title: string
    /** Markdown, stored as written. */
    body: string
    summary: string | null
    /** An http(s) URL or an asset reference of the application's. */
    coverImage: string | null
    /** The application's user id. Never in public output. */
    authorId: string
    /** The public byline. */
    authorName: string | null
    /** A `scheduled` post is public once `publishedAt` has passed. */
    status: 'draft' | 'scheduled' | 'published'
    /** Null exactly when the post is a draft. */
    publishedAt: string | null
    /** The path the post had before, so old links can be resolved. */
    originalPath: string | null
    commentsEnabled: number
    commentsModerated: number
    createdAt: string
    updatedAt: string
  }
  blogPostTag: {
    postId: string
    tag: string
  }
  blogComment: {
    id: string
    postId: string
    authorName: string
    /** Only for the moderator. Never in public output. */
    authorEmail: string
    /** Plain text. */
    body: string
    status: 'pending' | 'approved' | 'rejected'
    createdAt: string
    moderatedAt: string | null
  }
}

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {}

export interface SingletonServices extends CoreSingletonServices<Config> {
  kysely: Kysely<BlogDatabase>
}

export interface Services extends CoreServices<SingletonServices> {}
