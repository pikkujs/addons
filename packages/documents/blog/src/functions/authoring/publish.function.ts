import { pikkuFunc } from '#pikku/addon/function'
import { publish } from '../../lib/authoring.js'
import { PostOutput, PublishPostInput } from '../../lib/post.schemas.js'
import { loadManagedPost } from '../../lib/posts.js'

export const publishPost = pikkuFunc({
  description: 'Publish a post now, back-date it, or schedule it for a later instant, after which it is public without any job running',
  node: { displayName: 'Publish Post', category: 'Authoring', type: 'action' },
  input: PublishPostInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { id, publishedAt }) => {
    await publish(kysely, id, publishedAt)
    return await loadManagedPost(kysely, id)
  },
})
