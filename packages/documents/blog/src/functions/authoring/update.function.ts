import { pikkuFunc } from '#pikku/addon/function'
import { changePost } from '../../lib/authoring.js'
import { PostOutput, UpdatePostInput } from '../../lib/post.schemas.js'
import { loadManagedPost } from '../../lib/posts.js'

export const updatePost = pikkuFunc({
  description: 'Change fields of a post. A field left out keeps its value and null clears an optional one. Publication is not changed here',
  node: { displayName: 'Update Post', category: 'Authoring', type: 'action' },
  input: UpdatePostInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id, ...data }) => {
    await changePost(kysely, id, data)
    return await loadManagedPost(kysely, id)
  },
})
