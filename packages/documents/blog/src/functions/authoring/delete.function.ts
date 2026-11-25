import { pikkuFunc } from '#pikku/addon/function'
import { refuse } from '../../lib/errors.js'
import { DeletedOutput, IdInput } from '../../lib/schemas.js'

export const deletePost = pikkuFunc({
  description: 'Delete a post for good, with its tags and comments',
  node: { displayName: 'Delete Post', category: 'Authoring', type: 'action' },
  input: IdInput,
  output: DeletedOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id }) => {
    // The children are deleted here too, because SQLite cascades only with foreign keys switched on.
    await kysely.transaction().execute(async (trx) => {
      await trx.deleteFrom('blogComment').where('postId', '=', id).execute()
      await trx.deleteFrom('blogPostTag').where('postId', '=', id).execute()
      const deleted = await trx.deleteFrom('blogPost').where('id', '=', id).executeTakeFirst()
      if (!deleted.numDeletedRows) throw refuse('POST_NOT_FOUND')
    })
    return { deleted: true }
  },
})
