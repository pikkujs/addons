import { pikkuFunc } from '#pikku/addon/function'
import { unpublish } from '../../lib/authoring.js'
import { PostOutput } from '../../lib/post.schemas.js'
import { loadManagedPost } from '../../lib/posts.js'
import { IdInput } from '../../lib/schemas.js'

export const unpublishPost = pikkuFunc({
  description: 'Turn a published or scheduled post back into a draft and clear its publication date',
  node: { displayName: 'Unpublish Post', category: 'Authoring', type: 'action' },
  input: IdInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id }) => {
    await unpublish(kysely, id)
    return await loadManagedPost(kysely, id)
  },
})
