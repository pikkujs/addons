import { pikkuFunc } from '#pikku/addon/function'
import { ListAllCommentsInput, ListAllCommentsOutput } from '../../lib/comment.schemas.js'
import { toModeratedComment } from '../../lib/comments.js'

export const listAllComments = pikkuFunc({
  description: 'List comments with the email of each, oldest first, by status or post, for moderation',
  node: { displayName: 'List All Comments', category: 'Comments', type: 'action' },
  input: ListAllCommentsInput,
  output: ListAllCommentsOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { status, postId, limit = 50, offset = 0 }) => {
    let query = kysely.selectFrom('blogComment')
    if (status) query = query.where('status', '=', status)
    if (postId) query = query.where('postId', '=', postId)
    const { total } = await query.select((eb) => eb.fn.countAll().as('total')).executeTakeFirstOrThrow()
    const rows = await query.selectAll().orderBy('createdAt').orderBy('id').limit(limit).offset(offset).execute()
    return { comments: rows.map(toModeratedComment), total: Number(total), limit, offset }
  },
})
