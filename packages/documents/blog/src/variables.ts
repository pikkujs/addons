import { defineVariable } from '#pikku/addon/variables'
import { z } from 'zod'

/*
 * What the RSS feed says about the site. They are settings of the deployment,
 * not input of the public function, so a visitor cannot choose where the links
 * of a feed served by the site point.
 */

export const SiteUrlSchema = z.string()
export const FeedTitleSchema = z.string()
export const FeedDescriptionSchema = z.string()
export const PostPathSchema = z.string()

defineVariable({
  name: 'BLOG_SITE_URL',
  displayName: 'Blog site URL',
  description: 'The public http(s) address of the site, e.g. https://example.com. Needed for the RSS feed.',
  variableId: 'BLOG_SITE_URL',
  schema: SiteUrlSchema,
  optional: true,
})

defineVariable({
  name: 'BLOG_FEED_TITLE',
  displayName: 'Blog feed title',
  description: 'The title of the RSS feed. Defaults to "Blog".',
  variableId: 'BLOG_FEED_TITLE',
  schema: FeedTitleSchema,
  optional: true,
})

defineVariable({
  name: 'BLOG_FEED_DESCRIPTION',
  displayName: 'Blog feed description',
  description: 'The description of the RSS feed. Defaults to the title.',
  variableId: 'BLOG_FEED_DESCRIPTION',
  schema: FeedDescriptionSchema,
  optional: true,
})

defineVariable({
  name: 'BLOG_POST_PATH',
  displayName: 'Blog post path',
  description: 'The path of a post page, with {slug} and optionally {language}. Defaults to /blog/{slug}.',
  variableId: 'BLOG_POST_PATH',
  schema: PostPathSchema,
  optional: true,
})
