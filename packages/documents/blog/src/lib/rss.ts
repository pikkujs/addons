/*
 * RSS 2.0, built here so the addon needs no XML dependency. Every value goes
 * through `escapeXml`. Post bodies are not in the feed: markdown can carry raw
 * HTML, and a feed reader would render it.
 */

export interface FeedItem {
  id: string
  title: string
  link: string
  summary: string | null
  authorName: string | null
  tags: string[]
  publishedAt: string
}

export interface Feed {
  title: string
  link: string
  description: string
  language?: string
  items: FeedItem[]
}

/** Characters XML 1.0 forbids outright, escaped or not, lone surrogates among them. */
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }

export const escapeXml = (value: string): string => value.replace(NOT_XML, '').replace(/[&<>"']/g, (char) => ENTITIES[char]!)

const element = (name: string, value: string): string => `<${name}>${escapeXml(value)}</${name}>`

/**
 * A feed reader renders an item's description as HTML after reading the XML, so
 * a plain-text summary is escaped for HTML first and for XML second.
 */
const textDescription = (value: string): string => element('description', escapeXml(value))

const item = (entry: FeedItem): string =>
  [
    '<item>',
    element('title', entry.title),
    element('link', entry.link),
    `<guid isPermaLink="false">${escapeXml(`urn:uuid:${entry.id}`)}</guid>`,
    element('pubDate', new Date(entry.publishedAt).toUTCString()),
    ...(entry.summary ? [textDescription(entry.summary)] : []),
    ...(entry.authorName ? [element('dc:creator', entry.authorName)] : []),
    ...entry.tags.map((tag) => element('category', tag)),
    '</item>',
  ].join('\n')

export const buildRss = (feed: Feed): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    '<channel>',
    element('title', feed.title),
    element('link', feed.link),
    textDescription(feed.description),
    ...(feed.language ? [element('language', feed.language)] : []),
    ...feed.items.map(item),
    '</channel>',
    '</rss>',
    '',
  ].join('\n')
