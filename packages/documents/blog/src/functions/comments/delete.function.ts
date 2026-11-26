import { pikkuFunc } from '#pikku/addon/function'
import { removeComment } from '../../lib/comments.js'
import { refuse } from '../../lib/errors.js'
import { DeletedOutput, IdInput } from '../../lib/schemas.js'

export const deleteComment = pikkuFunc({
  description: "Delete a comment for good, with the commenter's name and email",
  node: { displayName: 'Delete Comment', category: 'Comments', type: 'action' },
  input: IdInput,
  output: DeletedOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id }) => {
    if (!(await removeComment(kysely, id))) throw refuse('COMMENT_NOT_FOUND')
    return { deleted: true }
  },
})
