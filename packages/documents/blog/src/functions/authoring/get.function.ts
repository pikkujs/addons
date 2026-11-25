import { pikkuFunc } from '#pikku/addon/function'
import { PostOutput } from '../../lib/post.schemas.js'
import { loadManagedPost } from '../../lib/posts.js'
import { IdInput } from '../../lib/schemas.js'

export const getPost = pikkuFunc({
  description: 'Read any post by id, drafts included, with its markdown body, for editing and preview',
  node: { displayName: 'Get Post', category: 'Authoring', type: 'action' },
  input: IdInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id }) => await loadManagedPost(kysely, id),
})
