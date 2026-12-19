import { FeatureUnavailableError } from '@pikku/core/errors'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { GetRssFeedInput, GetRssFeedOutput } from '../../lib/feed.schemas.js'
import { normalizeTag } from '../../lib/input.js'
import { postIdsWithTag, publicPosts, summaryColumns, tagsOf } from '../../lib/posts.js'
import { buildRss } from '../../lib/rss.js'

/** The configured site address without a trailing slash. */
const requireSiteUrl = (value: string | undefined): string => {
  const url = value && URL.canParse(value) ? new URL(value) : null
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password || url.search || url.hash) {
    throw new FeatureUnavailableError('BLOG_SITE_URL must be set to the http(s) address of the site')
  }
  return url.href.replace(/\/+$/, '')
}

const requirePostPath = (value: string): string => {
  if (!value.startsWith('/') || !value.includes('{slug}')) {
    throw new FeatureUnavailableError('BLOG_POST_PATH must start with / and contain {slug}')
  }
  return value
}

export const getRssFeed = pikkuSessionlessFunc({
  description: 'The RSS 2.0 feed of the newest public posts, with titles, summaries, authors and tags',
  node: { displayName: 'Get RSS Feed', category: 'Feeds', type: 'action' },
  input: GetRssFeedInput,
  output: GetRssFeedOutput,
  tags: ['addon'],
  expose: true,
  func: async ({ kysely, variables }, { language, tag, limit = 20 }) => {
    const siteUrl = requireSiteUrl(await variables.get('BLOG_SITE_URL'))
    const postPath = requirePostPath((await variables.get('BLOG_POST_PATH')) || '/blog/{slug}')
    const title = (await variables.get('BLOG_FEED_TITLE')) || 'Blog'
    const description = (await variables.get('BLOG_FEED_DESCRIPTION')) || title

    let query = publicPosts(kysely)
    if (language) query = query.where('blogPost.language', '=', language)
    if (tag) query = query.where('blogPost.id', 'in', postIdsWithTag(kysely, normalizeTag(tag)))
    const rows = await query
      .select(summaryColumns)
      .orderBy('blogPost.publishedAt', 'desc')
      .orderBy('blogPost.id')
      .limit(limit)
      .execute()
    const tags = await tagsOf(kysely, rows.map((row) => row.id))

    return {
      contentType: 'application/rss+xml; charset=utf-8',
      content: buildRss({
        title,
        link: siteUrl,
        description,
        language,
        items: rows.map((row) => ({
          id: row.id,
          title: row.title,
          link: `${siteUrl}${postPath
            .replaceAll('{language}', encodeURIComponent(row.language))
            .replaceAll('{slug}', encodeURIComponent(row.slug))}`,
          summary: row.summary,
          authorName: row.authorName,
          tags: tags.get(row.id) ?? [],
          publishedAt: row.publishedAt!,
        })),
      }),
    }
  },
})
