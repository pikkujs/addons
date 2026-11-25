import assert from 'node:assert/strict'
import { test } from 'node:test'
import { XMLParser, XMLValidator } from 'fast-xml-parser'
import { getRssFeed } from '@pikku/addon-blog'
import { buildRss } from '../../src/lib/rss.js'
import { SITE, call, createTestDb, published, refusal } from './harness.js'

const parse = (xml: string) => {
  assert.equal(XMLValidator.validate(xml), true, 'the feed is well-formed XML')
  const parser = new XMLParser({ processEntities: true, parseTagValue: false, trimValues: false, isArray: (name) => name === 'item' || name === 'category' })
  return parser.parse(xml).rss.channel
}

/** What a reader shows after rendering a value as HTML text. */
const fromHtmlText = (value: string) => value.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')

/** What XML 1.0 allows in a document at all. */
const FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|\p{Surrogate}/u

const hostile = {
  title: `]]></title><script>alert(1)</script> & "quotes" 'single'`,
  summary: '<img src=x onerror=alert(1)> Fish &amp; chips </description></item><item>',
  authorName: '</dc:creator><link>https://evil.example</link>',
  tags: ['a&b', '<![cdata[x]]>'],
  body: 'BODY-MARKER <script>alert(2)</script>',
}

test('hostile text cannot break out of the feed or reach a reader as HTML', async () => {
  const kysely = await createTestDb()
  await published(kysely, 'hostile', hostile)
  const { content, contentType } = await call(getRssFeed, kysely, {}, {
    variables: { ...SITE, BLOG_FEED_TITLE: 'A <b>&</b> B', BLOG_FEED_DESCRIPTION: '<script>alert(3)</script>' },
  })
  assert.equal(contentType, 'application/rss+xml; charset=utf-8')
  assert.ok(!content.includes('<script'))
  assert.ok(!content.includes('<img'))
  assert.ok(!content.includes('<![CDATA['))
  assert.ok(!content.includes('BODY-MARKER'), 'no markdown body in the feed')
  assert.equal(content.split('<item>').length - 1, 1)
  assert.equal(content.split('<link>').length - 1, 2, 'the channel link and the one item link')

  const channel = parse(content)
  const [item] = channel.item
  // A reader may render any of these as HTML, so after the XML is read each must still be escaped.
  const typed = [channel.title, channel.description, item.title, item.description, item['dc:creator'], ...item.category]
  for (const value of typed) assert.ok(!/[<>]/.test(value), value)
  assert.equal(fromHtmlText(item.title), hostile.title)
  assert.equal(fromHtmlText(item['dc:creator']), hostile.authorName)
  assert.deepEqual(item.category.map(fromHtmlText).sort(), [...hostile.tags].sort())
  assert.equal(fromHtmlText(channel.title), 'A <b>&</b> B')
  assert.ok(item.description.startsWith('&lt;img src=x onerror=alert(1)&gt; Fish &amp;amp; chips'))
})

test('titles, summaries, author names and tags are escaped the same way', () => {
  const typed = `Q&A: "x" isn't <b> &lt;i&gt;`
  const built = buildRss({
    title: typed,
    link: 'https://example.com',
    description: typed,
    items: [{ id: '1', title: typed, link: 'https://example.com/?a=1&b=2', summary: typed, authorName: typed, tags: [typed], publishedAt: '2026-01-01T00:00:00Z' }],
  })
  const channel = parse(built)
  const [item] = channel.item
  const expected = `Q&amp;A: "x" isn't &lt;b&gt; &amp;lt;i&amp;gt;`
  for (const value of [channel.title, channel.description, item.title, item.description, item['dc:creator'], item.category[0]]) {
    assert.equal(value, expected)
  }
  assert.equal(item.link, 'https://example.com/?a=1&b=2', 'a link is an address, escaped for XML only')
})

test('characters XML forbids are removed, others survive', async () => {
  const summary = 'a\u0001b\u000Bc\uFFFEd\uD800e \u{1F331} \u00FC\ttab'
  const clean = 'abcde \u{1F331} \u00FC\ttab'
  const built = buildRss({
    title: 't\uDFFF',
    link: 'https://example.com',
    description: 'd',
    items: [{ id: '1', title: 'x\u0000', link: 'l', summary, authorName: null, tags: [], publishedAt: '2026-01-01T00:00:00Z' }],
  })
  assert.ok(!FORBIDDEN.test(built))
  assert.equal(parse(built).item[0].description, clean)

  // Through a database, which stores a lone surrogate as the replacement character.
  const kysely = await createTestDb()
  await published(kysely, 'bytes', { summary })
  const { content } = await call(getRssFeed, kysely, {})
  assert.ok(!FORBIDDEN.test(content))
  assert.equal(parse(content).item[0].description, clean.replace('de ', 'd\uFFFDe '))
})

test('links come from the configured site and path, with the slug encoded', async () => {
  const kysely = await createTestDb()
  await published(kysely, 'über-uns', { language: 'de' }, '2026-01-02T03:04:05Z')
  await published(kysely, 'about')
  const feed = parse(
    (await call(getRssFeed, kysely, { language: 'de' }, {
      variables: { BLOG_SITE_URL: 'https://example.com/site/', BLOG_POST_PATH: '/{language}/journal/{slug}' },
    })).content
  )
  assert.equal(feed.link, 'https://example.com/site')
  assert.equal(feed.language, 'de')
  assert.equal(feed.title, 'Blog')
  assert.equal(feed.item.length, 1)
  assert.equal(feed.item[0].link, 'https://example.com/site/de/journal/%C3%BCber-uns')
  assert.equal(feed.item[0].pubDate, 'Fri, 02 Jan 2026 03:04:05 GMT')
  assert.match(feed.item[0].guid['#text'] ?? feed.item[0].guid, /^urn:uuid:[0-9a-f-]{36}$/)
})

test('the feed holds the newest posts up to the limit', async () => {
  const kysely = await createTestDb()
  for (let day = 1; day <= 25; day++) {
    await published(kysely, `day-${day}`, {}, `2026-01-${String(day).padStart(2, '0')}T00:00:00Z`)
  }
  const titles = async (limit?: number) => parse((await call(getRssFeed, kysely, { limit })).content).item.map((item: { title: string }) => item.title)
  assert.equal((await titles()).length, 20)
  assert.deepEqual(await titles(2), ['Title day-25', 'Title day-24'])
})

test('a missing or unsafe feed setting refuses the feed', async () => {
  const kysely = await createTestDb()
  for (const variables of [
    {},
    { BLOG_SITE_URL: 'javascript:alert(1)' },
    { BLOG_SITE_URL: 'example.com' },
    { BLOG_SITE_URL: 'https://user:pass@example.com' },
    { BLOG_SITE_URL: 'https://example.com/?a=1' },
    { ...SITE, BLOG_POST_PATH: 'https://evil.example/{slug}' },
    { ...SITE, BLOG_POST_PATH: '@evil.example/{slug}' },
    { ...SITE, BLOG_POST_PATH: '/blog' },
  ] as Record<string, string>[]) {
    assert.match(await refusal(call(getRssFeed, kysely, {}, { variables })), /^FeatureUnavailableError:/, JSON.stringify(variables))
  }
})
