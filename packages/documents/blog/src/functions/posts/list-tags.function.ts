import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { ListTagsInput, ListTagsOutput } from '../../lib/post.schemas.js'
import { publicPosts } from '../../lib/posts.js'

export const listTags = pikkuSessionlessFunc({
  description: 'List the tags of public posts with how many public posts carry each, most used first',
  node: { displayName: 'List Tags', category: 'Posts', type: 'action' },
  input: ListTagsInput,
  output: ListTagsOutput,
  tags: ['addon'],
  expose: true,
  func: async ({ kysely }, { language, limit = 100, offset = 0 }) => {
    let visible = publicPosts(kysely)
    if (language) visible = visible.where('blogPost.language', '=', language)
    const tagged = visible.innerJoin('blogPostTag', 'blogPostTag.postId', 'blogPost.id')
    const { total } = await tagged
      .select((eb) => eb.fn.count('blogPostTag.tag').distinct().as('total'))
      .executeTakeFirstOrThrow()
    const rows = await tagged
      .select(['blogPostTag.tag', (eb) => eb.fn.countAll().as('count')])
      .groupBy('blogPostTag.tag')
      .orderBy('count', 'desc')
      .orderBy('blogPostTag.tag')
      .limit(limit)
      .offset(offset)
      .execute()
    return { tags: rows.map((row) => ({ tag: row.tag, count: Number(row.count) })), total: Number(total), limit, offset }
  },
})
