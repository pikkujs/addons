import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { ListCommentsInput, ListCommentsOutput } from '../../lib/comment.schemas.js'
import { requirePublicPost } from '../../lib/posts.js'

export const listComments = pikkuSessionlessFunc({
  description: 'List the approved comments of a public post, oldest first. A post with comments off shows none',
  node: { displayName: 'List Comments', category: 'Comments', type: 'action' },
  input: ListCommentsInput,
  output: ListCommentsOutput,
  tags: ['addon'],
  expose: true,
  func: async ({ kysely }, { postId, limit = 50, offset = 0 }) => {
    const post = await requirePublicPost(kysely, postId)
    if (post.commentsEnabled !== 1) return { comments: [], total: 0, limit, offset }
    const approved = kysely.selectFrom('blogComment').where('postId', '=', post.id).where('status', '=', 'approved')
    const { total } = await approved.select((eb) => eb.fn.countAll().as('total')).executeTakeFirstOrThrow()
    const rows = await approved
      .select(['id', 'authorName', 'body', 'createdAt'])
      .orderBy('createdAt')
      .orderBy('id')
      .limit(limit)
      .offset(offset)
      .execute()
    return {
      comments: rows.map((row) => ({ id: row.id, name: row.authorName, body: row.body, createdAt: row.createdAt })),
      total: Number(total),
      limit,
      offset,
    }
  },
})
