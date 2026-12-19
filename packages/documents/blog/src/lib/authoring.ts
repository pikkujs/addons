/**
 * The changes an editor makes to a post, each with the blog's rules in it. The
 * authoring functions and the collection handlers are two callers of these.
 */
import { refuse } from './errors.js'
import { normalizeTags, requireInstant } from './input.js'
import { postColumns, type WrittenFields } from './post-input.js'
import { isPublic, loadManagedPost, refusingDuplicates, replaceTags, type Db } from './posts.js'

export type DraftFields = WrittenFields & {
  language: string
  slug: string
  title: string
  body: string
  authorId: string
  tags?: string[]
}

/** A new post, which is always a draft. Answers its id. */
export const createDraft = async (db: Db, data: DraftFields): Promise<string> => {
  const columns = postColumns(data)
  const tags = normalizeTags(data.tags ?? [])
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  const post = {
    id,
    language: data.language,
    slug: columns.slug!,
    title: columns.title!,
    body: columns.body!,
    summary: columns.summary ?? null,
    coverImage: columns.coverImage ?? null,
    authorId: columns.authorId!,
    authorName: columns.authorName ?? null,
    originalPath: columns.originalPath ?? null,
    commentsEnabled: columns.commentsEnabled ?? 0,
    commentsModerated: columns.commentsModerated ?? 1,
    status: 'draft' as const,
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
  }
  await refusingDuplicates(db, post, () =>
    db.transaction().execute(async (trx) => {
      await trx.insertInto('blogPost').values(post).execute()
      await replaceTags(trx, id, tags)
    })
  )
  return id
}

/**
 * Changes the fields given and no others, never the publication. With
 * `expectedUpdatedAt` the change is made only to the post as it was read.
 */
export const changePost = async (db: Db, id: string, data: WrittenFields & { tags?: string[] }, expectedUpdatedAt?: string): Promise<void> => {
  const columns = postColumns(data)
  const tags = data.tags && normalizeTags(data.tags)
  const current = await loadManagedPost(db, id)
  await refusingDuplicates(
    db,
    {
      id,
      language: columns.language ?? current.language,
      slug: columns.slug ?? current.slug,
      originalPath: columns.originalPath,
    },
    () =>
      db.transaction().execute(async (trx) => {
        // The post row first: its lock makes concurrent updates replace the tags one after another.
        let update = trx
          .updateTable('blogPost')
          .set({ ...columns, updatedAt: new Date().toISOString() })
          .where('id', '=', id)
        if (expectedUpdatedAt !== undefined) update = update.where('updatedAt', '=', expectedUpdatedAt)
        const { numUpdatedRows } = await update.executeTakeFirstOrThrow()
        if (!numUpdatedRows) throw refuse(expectedUpdatedAt === undefined ? 'POST_NOT_FOUND' : 'POST_CHANGED')
        if (tags) await replaceTags(trx, id, tags)
      })
  )
}

/** Publishes now, back-dates, or schedules for a later instant. */
export const publish = async (db: Db, id: string, publishedAt?: string): Promise<void> => {
  const requested = publishedAt === undefined ? undefined : requireInstant(publishedAt, 'publishedAt')
  const current = await loadManagedPost(db, id)
  const now = new Date().toISOString()
  const date = requested ?? (isPublic(current, now) ? current.publishedAt! : now)
  await db
    .updateTable('blogPost')
    .set({ status: date > now ? 'scheduled' : 'published', publishedAt: date, updatedAt: now })
    .where('id', '=', id)
    .execute()
}

export const unpublish = async (db: Db, id: string): Promise<void> => {
  await db
    .updateTable('blogPost')
    .set({ status: 'draft', publishedAt: null, updatedAt: new Date().toISOString() })
    .where('id', '=', id)
    .execute()
}

/** Deletes a post with its tags and comments. Answers whether there was one. */
export const removePost = async (db: Db, id: string): Promise<boolean> =>
  await db.transaction().execute(async (trx) => {
    // The children are deleted here too, because SQLite cascades only with foreign keys switched on.
    await trx.deleteFrom('blogComment').where('postId', '=', id).execute()
    await trx.deleteFrom('blogPostTag').where('postId', '=', id).execute()
    const deleted = await trx.deleteFrom('blogPost').where('id', '=', id).executeTakeFirst()
    return Boolean(deleted.numDeletedRows)
  })
