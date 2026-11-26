import type { ExpressionBuilder, Kysely, Selectable } from 'kysely'
import type { BlogDatabase } from '../../types/application-types.js'
import { refuse } from './errors.js'

export type Db = Kysely<BlogDatabase>
export type PostRow = Selectable<BlogDatabase['blogPost']>

/**
 * The one definition of what the public may see, decided at read time. Every
 * public query starts here, so a draft, or a post scheduled for later, is in no
 * list, count, tag, feed or comment thread.
 */
export const publicPosts = (db: Db, now: string = new Date().toISOString()) =>
  db
    .selectFrom('blogPost')
    .where('blogPost.status', 'in', ['published', 'scheduled'])
    .where('blogPost.publishedAt', '<=', now)

/** The rows that are of a status at `now`, as `statusAt` reads one. */
export const ofStatus = (eb: ExpressionBuilder<BlogDatabase, 'blogPost'>, status: PostRow['status'], now: string) =>
  status === 'draft'
    ? eb('status', '=', 'draft')
    : eb.and([eb('status', '!=', 'draft'), eb('publishedAt', status === 'scheduled' ? '>' : '<=', now)])

export const postIdsWithTag = (db: Db, tag: string) =>
  db.selectFrom('blogPostTag').select('blogPostTag.postId').where('blogPostTag.tag', '=', tag)

export const isPublic = (post: Pick<PostRow, 'status' | 'publishedAt'>, now: string): boolean =>
  post.status !== 'draft' && post.publishedAt !== null && post.publishedAt <= now

export const requirePublicPost = async (db: Db, id: string) => {
  const post = await publicPosts(db)
    .select(['blogPost.id', 'blogPost.commentsEnabled', 'blogPost.commentsModerated'])
    .where('blogPost.id', '=', id)
    .executeTakeFirst()
  if (!post) throw refuse('POST_NOT_FOUND')
  return post
}

export const tagsOf = async (db: Db, postIds: string[]): Promise<Map<string, string[]>> => {
  const tags = new Map<string, string[]>()
  if (!postIds.length) return tags
  const rows = await db.selectFrom('blogPostTag').select(['postId', 'tag']).where('postId', 'in', postIds).orderBy('tag').execute()
  for (const { postId, tag } of rows) tags.set(postId, [...(tags.get(postId) ?? []), tag])
  return tags
}

export const summaryColumns = [
  'blogPost.id',
  'blogPost.language',
  'blogPost.slug',
  'blogPost.title',
  'blogPost.summary',
  'blogPost.coverImage',
  'blogPost.authorName',
  'blogPost.publishedAt',
  'blogPost.originalPath',
  'blogPost.commentsEnabled',
] as const

type SummaryRow = Pick<PostRow, (typeof summaryColumns)[number] extends `blogPost.${infer Column}` ? Column : never>

/**
 * The public shape of a post, field by field: whatever else a row carries, the
 * author's user id included, stays behind.
 */
export const toPublicSummary = (row: SummaryRow, tags: string[] = []) => ({
  id: row.id,
  language: row.language,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  coverImage: row.coverImage,
  authorName: row.authorName,
  tags,
  publishedAt: row.publishedAt!,
  originalPath: row.originalPath,
  commentsEnabled: row.commentsEnabled === 1,
})

type ManagedRow = Omit<PostRow, 'commentsEnabled' | 'commentsModerated' | 'body'> & {
  commentsEnabled: number
  commentsModerated: number
}

/** What a row is at `now`: past a draft, the publication date alone tells scheduled from published. */
export const statusAt = (post: Pick<PostRow, 'status' | 'publishedAt'>, now: string): PostRow['status'] => {
  if (post.status === 'draft') return 'draft'
  return isPublic(post, now) ? 'published' : 'scheduled'
}

/** The editor's view of a row. A scheduled post whose time has passed is published. */
export const toManagedPost = <Row extends ManagedRow>({ commentsEnabled, commentsModerated, ...row }: Row, tags: string[] = []) => ({
  ...row,
  status: statusAt(row, new Date().toISOString()),
  tags,
  commentsEnabled: commentsEnabled === 1,
  commentsModerated: commentsModerated === 1,
})

export const loadManagedPost = async (db: Db, id: string) => {
  const row = await db.selectFrom('blogPost').selectAll().where('id', '=', id).executeTakeFirst()
  if (!row) throw refuse('POST_NOT_FOUND')
  return toManagedPost(row, (await tagsOf(db, [id])).get(id))
}

export const replaceTags = async (db: Db, postId: string, tags: string[]): Promise<void> => {
  await db.deleteFrom('blogPostTag').where('postId', '=', postId).execute()
  if (tags.length) {
    await db
      .insertInto('blogPostTag')
      .values(tags.map((tag) => ({ postId, tag })))
      .execute()
  }
}

/**
 * Runs a write that may hit a unique constraint. The constraints decide, so two
 * concurrent writers cannot both take a slug or a path. Engines report the
 * violation differently, so after a failure the loser looks for the holder,
 * outside the failed transaction, and names what was taken.
 */
export const refusingDuplicates = async (
  db: Db,
  post: { id: string; language: string; slug: string; originalPath?: string | null },
  write: () => Promise<void>
): Promise<void> => {
  try {
    await write()
  } catch (error) {
    const others = db.selectFrom('blogPost').select('id').where('id', '!=', post.id)
    if (await others.where('language', '=', post.language).where('slug', '=', post.slug).executeTakeFirst()) {
      throw refuse('SLUG_TAKEN')
    }
    if (post.originalPath && (await others.where('originalPath', '=', post.originalPath).executeTakeFirst())) {
      throw refuse('PATH_TAKEN')
    }
    throw error
  }
}
