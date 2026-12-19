import type { Selectable } from 'kysely'
import type { BlogDatabase } from '../../types/application-types.js'
import { refuse } from './errors.js'
import type { Db } from './posts.js'

/** The moderator's view of a comment, email included. Public output is built separately. */
export const toModeratedComment = (row: Selectable<BlogDatabase['blogComment']>) => ({
  id: row.id,
  postId: row.postId,
  name: row.authorName,
  email: row.authorEmail,
  body: row.body,
  status: row.status,
  createdAt: row.createdAt,
  moderatedAt: row.moderatedAt,
})

export const moderate = async (db: Db, id: string, status: 'approved' | 'rejected') => {
  await db.updateTable('blogComment').set({ status, moderatedAt: new Date().toISOString() }).where('id', '=', id).execute()
  const row = await db.selectFrom('blogComment').selectAll().where('id', '=', id).executeTakeFirst()
  if (!row) throw refuse('COMMENT_NOT_FOUND')
  return toModeratedComment(row)
}

/** Answers whether there was such a comment. */
export const removeComment = async (db: Db, id: string): Promise<boolean> => {
  const deleted = await db.deleteFrom('blogComment').where('id', '=', id).executeTakeFirst()
  return Boolean(deleted.numDeletedRows)
}
