import { pikkuFunc } from '#pikku/addon/function'
import { refuse } from '../../lib/errors.js'
import { normalizeTags } from '../../lib/input.js'
import { postColumns } from '../../lib/post-input.js'
import { CreatePostInput, PostOutput } from '../../lib/post.schemas.js'
import { loadManagedPost, refusingDuplicates, replaceTags } from '../../lib/posts.js'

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
    const columns = postColumns({ ...data, authorId })
    const tags = normalizeTags(data.tags ?? [])
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const post = {
      id,
      language: data.language,
      slug: columns.slug!,
      title: columns.title!,
      body: columns.body!,
      summary: columns.summary ?? null,
      coverImage: columns.coverImage ?? null,
      authorId: columns.authorId!,
      authorName: columns.authorName ?? null,
      originalPath: columns.originalPath ?? null,
      commentsEnabled: columns.commentsEnabled ?? 0,
      commentsModerated: columns.commentsModerated ?? 1,
      status: 'draft' as const,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    }
    await refusingDuplicates(kysely, post, () =>
      kysely.transaction().execute(async (trx) => {
        await trx.insertInto('blogPost').values(post).execute()
        await replaceTags(trx, id, tags)
      })
    )
    return await loadManagedPost(kysely, id)
  },
})
