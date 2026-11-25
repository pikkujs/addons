import { pikkuFunc } from '#pikku/addon/function'
import { CommentOutput } from '../../lib/comment.schemas.js'
import { moderate } from '../../lib/comments.js'
import { IdInput } from '../../lib/schemas.js'

export const approveComment = pikkuFunc({
  description: 'Approve a comment, which makes it public',
  node: { displayName: 'Approve Comment', category: 'Comments', type: 'action' },
  input: IdInput,
  output: CommentOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id }) => await moderate(kysely, id, 'approved'),
})
