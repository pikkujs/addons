import { pikkuFunc } from '#pikku/addon/function'
import { createDraft } from '../../lib/authoring.js'
import { refuse } from '../../lib/errors.js'
import { CreatePostInput, PostOutput } from '../../lib/post.schemas.js'
import { loadManagedPost } from '../../lib/posts.js'

export const createPost = pikkuFunc({
  description: 'Create a post as a draft. Publish it with publishPost',
  node: { displayName: 'Create Post', category: 'Authoring', type: 'action' },
  input: CreatePostInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, data, { session }) => {
    const authorId = data.authorId ?? session?.userId
    if (!authorId) throw refuse('INVALID_INPUT', 'the session has no userId, so give an authorId')
    return await loadManagedPost(kysely, await createDraft(kysely, { ...data, authorId }))
  },
})
