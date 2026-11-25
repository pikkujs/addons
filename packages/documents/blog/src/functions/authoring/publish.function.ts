import { pikkuFunc } from '#pikku/addon/function'
import { requireInstant } from '../../lib/input.js'
import { PostOutput, PublishPostInput } from '../../lib/post.schemas.js'
import { isPublic, loadManagedPost } from '../../lib/posts.js'

export const publishPost = pikkuFunc({
  description: 'Publish a post now, back-date it, or schedule it for a later instant, after which it is public without any job running',
  node: { displayName: 'Publish Post', category: 'Authoring', type: 'action' },
  input: PublishPostInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, data) => {
    const requested = data.publishedAt === undefined ? undefined : requireInstant(data.publishedAt, 'publishedAt')
    const current = await loadManagedPost(kysely, data.id)
    const now = new Date().toISOString()
    const publishedAt = requested ?? (isPublic(current, now) ? current.publishedAt! : now)
    await kysely
      .updateTable('blogPost')
      .set({ status: publishedAt > now ? 'scheduled' : 'published', publishedAt, updatedAt: now })
      .where('id', '=', data.id)
      .execute()
    return await loadManagedPost(kysely, data.id)
  },
})
