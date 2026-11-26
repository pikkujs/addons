import { pikkuFunc } from '#pikku/addon/function'
import { removePost } from '../../lib/authoring.js'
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
    if (!(await removePost(kysely, id))) throw refuse('POST_NOT_FOUND')
    return { deleted: true }
  },
})
