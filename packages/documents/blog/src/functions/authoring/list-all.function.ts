import { pikkuFunc } from '#pikku/addon/function'
import { normalizeTag, requireText } from '../../lib/input.js'
import { ListAllPostsInput, ListAllPostsOutput } from '../../lib/post.schemas.js'
import { postIdsWithTag, tagsOf, toManagedPost } from '../../lib/posts.js'

export const listAllPosts = pikkuFunc({
  description: 'List posts of every status, last changed first, without their bodies',
  node: { displayName: 'List All Posts', category: 'Authoring', type: 'action' },
  input: ListAllPostsInput,
  output: ListAllPostsOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, { status, language, tag, authorId, limit = 20, offset = 0 }) => {
    const now = new Date().toISOString()
    let query = kysely.selectFrom('blogPost')
    if (status === 'draft') query = query.where('status', '=', 'draft')
    if (status === 'scheduled') query = query.where('status', '!=', 'draft').where('publishedAt', '>', now)
    if (status === 'published') query = query.where('status', '!=', 'draft').where('publishedAt', '<=', now)
    if (language) query = query.where('language', '=', language)
    if (authorId) query = query.where('authorId', '=', requireText(authorId, 'authorId'))
    if (tag) query = query.where('id', 'in', postIdsWithTag(kysely, normalizeTag(tag)))
    const { total } = await query.select((eb) => eb.fn.countAll().as('total')).executeTakeFirstOrThrow()
    const rows = await query
      .select([
        'id',
        'language',
        'slug',
        'title',
        'summary',
        'coverImage',
        'authorId',
        'authorName',
        'status',
        'publishedAt',
        'originalPath',
        'commentsEnabled',
        'commentsModerated',
        'createdAt',
        'updatedAt',
      ])
      .orderBy('updatedAt', 'desc')
      .orderBy('id')
      .limit(limit)
      .offset(offset)
      .execute()
    const tags = await tagsOf(kysely, rows.map((row) => row.id))
    return { posts: rows.map((row) => toManagedPost(row, tags.get(row.id))), total: Number(total), limit, offset }
  },
})
