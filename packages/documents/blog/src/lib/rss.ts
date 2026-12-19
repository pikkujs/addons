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

const HTML_TEXT: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' }

/**
 * Text a person typed: titles, summaries, author names and tags. Feed readers
 * render some of these as HTML after reading the XML, so each is escaped as HTML
 * text first and for XML second. Quotes need no HTML escaping outside a tag.
 */
const textElement = (name: string, value: string): string =>
  element(name, value.replace(/[&<>]/g, (char) => HTML_TEXT[char]!))

const item = (entry: FeedItem): string =>
  [
    '<item>',
    textElement('title', entry.title),
    element('link', entry.link),
    `<guid isPermaLink="false">${escapeXml(`urn:uuid:${entry.id}`)}</guid>`,
    element('pubDate', new Date(entry.publishedAt).toUTCString()),
    ...(entry.summary ? [textElement('description', entry.summary)] : []),
    ...(entry.authorName ? [textElement('dc:creator', entry.authorName)] : []),
    ...entry.tags.map((tag) => textElement('category', tag)),
    '</item>',
  ].join('\n')

export const buildRss = (feed: Feed): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    '<channel>',
    textElement('title', feed.title),
    element('link', feed.link),
    textElement('description', feed.description),
    ...(feed.language ? [element('language', feed.language)] : []),
    ...feed.items.map(item),
    '</channel>',
    '</rss>',
    '',
  ].join('\n')
