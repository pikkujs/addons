import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { normalizeTag, requireText } from '../../lib/input.js'
import { ListPublishedPostsInput, ListPublishedPostsOutput } from '../../lib/post.schemas.js'
import { postIdsWithTag, publicPosts, summaryColumns, tagsOf, toPublicSummary } from '../../lib/posts.js'

export const listPublishedPosts = pikkuSessionlessFunc({
  description: 'List public posts, newest first, a page at a time, optionally by tag, language or author name',
  node: { displayName: 'List Published Posts', category: 'Posts', type: 'action' },
  input: ListPublishedPostsInput,
  output: ListPublishedPostsOutput,
  tags: ['addon'],
  expose: true,
  func: async ({ kysely }, { tag, language, author, limit = 10, offset = 0 }) => {
    let query = publicPosts(kysely)
    if (language) query = query.where('blogPost.language', '=', language)
    if (author) query = query.where('blogPost.authorName', '=', requireText(author, 'author').trim())
    if (tag) query = query.where('blogPost.id', 'in', postIdsWithTag(kysely, normalizeTag(tag)))
    const { total } = await query.select((eb) => eb.fn.countAll().as('total')).executeTakeFirstOrThrow()
    const rows = await query
      .select(summaryColumns)
      .orderBy('blogPost.publishedAt', 'desc')
      .orderBy('blogPost.id')
      .limit(limit)
      .offset(offset)
      .execute()
    const tags = await tagsOf(kysely, rows.map((row) => row.id))
    return { posts: rows.map((row) => toPublicSummary(row, tags.get(row.id))), total: Number(total), limit, offset }
  },
})
