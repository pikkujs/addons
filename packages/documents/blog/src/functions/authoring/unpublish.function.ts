import { pikkuFunc } from '#pikku/addon/function'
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
    await kysely
      .updateTable('blogPost')
      .set({ status: 'draft', publishedAt: null, updatedAt: new Date().toISOString() })
      .where('id', '=', id)
      .execute()
    return await loadManagedPost(kysely, id)
  },
})
