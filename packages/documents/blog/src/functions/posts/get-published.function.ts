import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { refuse } from '../../lib/errors.js'
import { normalizePath, requireText } from '../../lib/input.js'
import { GetPublishedPostInput, PublicPostOutput } from '../../lib/post.schemas.js'
import { publicPosts, summaryColumns, tagsOf, toPublicSummary } from '../../lib/posts.js'

export const getPublishedPost = pikkuSessionlessFunc({
  description: 'Read one public post, by its slug and language or by the path it had on the old site',
  node: { displayName: 'Get Published Post', category: 'Posts', type: 'action' },
  input: GetPublishedPostInput,
  output: PublicPostOutput,
  tags: ['addon'],
  expose: true,
  func: async ({ kysely }, { slug, language, originalPath }) => {
    let query = publicPosts(kysely).select(summaryColumns).select(['blogPost.body', 'blogPost.updatedAt'])
    if (originalPath !== undefined && slug === undefined && language === undefined) {
      query = query.where('blogPost.originalPath', '=', normalizePath(originalPath))
    } else if (originalPath === undefined && slug !== undefined && language !== undefined) {
      query = query.where('blogPost.slug', '=', requireText(slug, 'slug')).where('blogPost.language', '=', language)
    } else {
      throw refuse('INVALID_INPUT', 'give either slug and language, or originalPath')
    }
    const row = await query.executeTakeFirst()
    if (!row) throw refuse('POST_NOT_FOUND')
    const tags = await tagsOf(kysely, [row.id])
    return { ...toPublicSummary(row, tags.get(row.id)), body: row.body, updatedAt: row.updatedAt }
  },
})
