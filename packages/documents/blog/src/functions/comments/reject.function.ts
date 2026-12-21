import { pikkuFunc } from '#pikku/addon/function'
import { CommentOutput } from '../../lib/comment.schemas.js'
import { moderate } from '../../lib/comments.js'
import { IdInput } from '../../lib/schemas.js'

export const rejectComment = pikkuFunc({
  description: 'Reject a comment, which hides it from the public and keeps it',
  node: { displayName: 'Reject Comment', category: 'Comments', type: 'action' },
  input: IdInput,
  output: CommentOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id }) => await moderate(kysely, id, 'rejected'),
})
