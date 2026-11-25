import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import {
  createComment,
  getPost,
  getPublishedPost,
  getRssFeed,
  listAllPosts,
  listComments,
  listPublishedPosts,
  listTags,
  publishPost,
  unpublishPost,
  updatePost,
} from '@pikku/addon-blog'
import { NOT_FOUND, call, comment, createTestDb, draft, published, refusal, startPostgres, type Db } from './harness.js'

const HOUR = 3_600_000
const at = (offset: number) => new Date(Date.now() + offset).toISOString()

/** Every hidden post has its own slug, tag, language, author and old path, each containing HIDDEN. */
const hiddenExtras = (kind: string, language: string) => ({
  title: `HIDDEN title ${kind}`,
  body: `HIDDEN body ${kind}`,
  summary: `HIDDEN summary ${kind}`,
  language,
  authorName: `HIDDEN author ${kind}`,
  originalPath: `/old/HIDDEN-${kind}`,
  tags: ['shared', `HIDDEN-tag-${kind}`],
  commentsEnabled: true,
  commentsModerated: false,
})

const seed = async (kysely: Db) => {
  const visible = await published(kysely, 'visible', { tags: ['shared'], authorName: 'Ada', originalPath: '/old/visible', commentsEnabled: true })

  const never = await draft(kysely, 'hidden-draft', hiddenExtras('draft', 'aa'))
  const scheduled = await published(kysely, 'hidden-scheduled', hiddenExtras('scheduled', 'bb'), at(HOUR))

  // Published with comments on, commented, then taken back.
  const retracted = await published(kysely, 'hidden-retracted', hiddenExtras('retracted', 'cc'))
  await comment(kysely, retracted.id, 'HIDDEN Commenter', true)
  await call(unpublishPost, kysely, { id: retracted.id })

  // A row no function writes: marked published, but dated later. The date decides.
  const future = await published(kysely, 'hidden-future', hiddenExtras('future', 'dd'), at(HOUR))
  await kysely.updateTable('blogPost').set({ status: 'published' }).where('id', '=', future.id).execute()

  // And one with a date but still a draft. The status decides.
  const dated = await draft(kysely, 'hidden-dated', hiddenExtras('dated', 'ee'))
  await kysely.updateTable('blogPost').set({ publishedAt: at(-HOUR) }).where('id', '=', dated.id).execute()

  return { visible, hidden: [never, scheduled, retracted, future, dated] }
}

const leakChecks = async (kysely: Db) => {
  const { visible, hidden } = await seed(kysely)
  const outputs: unknown[] = []
  const seen = async <T>(promise: Promise<T>) => {
    const output = await promise
    outputs.push(output)
    return output
  }

  const all = await seen(call(listPublishedPosts, kysely, {}))
  assert.equal(all.total, 1)
  assert.deepEqual(all.posts.map((post) => post.slug), ['visible'])
  assert.equal((await seen(call(listPublishedPosts, kysely, { offset: 1 }))).posts.length, 0)

  const byTag = await seen(call(listPublishedPosts, kysely, { tag: 'shared' }))
  assert.equal(byTag.total, 1)

  for (const post of hidden) {
    for (const filter of [{ language: post.language }, { author: post.authorName! }, { tag: post.tags.find((tag) => tag !== 'shared')! }]) {
      const filtered = await call(listPublishedPosts, kysely, filter)
      assert.deepEqual([filtered.total, filtered.posts.length], [0, 0], `${post.slug} ${JSON.stringify(filter)}`)
    }
    assert.equal(await refusal(call(getPublishedPost, kysely, { slug: post.slug, language: post.language })), NOT_FOUND)
    assert.equal(await refusal(call(getPublishedPost, kysely, { originalPath: post.originalPath! })), NOT_FOUND)
    assert.deepEqual(await call(listTags, kysely, { language: post.language }), { tags: [], total: 0, limit: 100, offset: 0 })
    assert.equal(await refusal(call(listComments, kysely, { postId: post.id })), NOT_FOUND)
    assert.equal(
      await refusal(call(createComment, kysely, { postId: post.id, name: 'Eve', email: 'eve@example.com', body: 'hi' })),
      NOT_FOUND
    )
    const feed = await seen(call(getRssFeed, kysely, { language: post.language }))
    assert.ok(!feed.content.includes('<item>'))
    // The owner still sees it.
    assert.equal((await call(getPost, kysely, { id: post.id })).id, post.id)
  }

  const tags = await seen(call(listTags, kysely, {}))
  assert.deepEqual(tags.tags, [{ tag: 'shared', count: 1 }])
  assert.equal(tags.total, 1)

  const feed = await seen(call(getRssFeed, kysely, {}))
  assert.equal(feed.content.split('<item>').length - 1, 1)
  assert.equal((await seen(call(getRssFeed, kysely, { tag: 'shared' }))).content.split('<item>').length - 1, 1)

  await seen(call(getPublishedPost, kysely, { slug: 'visible', language: 'en' }))
  await seen(call(getPublishedPost, kysely, { originalPath: '/old/visible' }))
  await seen(call(listComments, kysely, { postId: visible.id }))

  const everything = JSON.stringify(outputs)
  assert.ok(!/hidden/i.test(everything), 'no public output mentions anything of a hidden post')
  assert.ok(!everything.includes('user-secret-id-1'), 'no public output carries the author user id')

  const managed = await call(listAllPosts, kysely, {})
  assert.equal(managed.total, 6)
  const slugsBy = async (status: 'draft' | 'scheduled' | 'published') =>
    (await call(listAllPosts, kysely, { status })).posts.map((post) => post.slug).sort()
  assert.deepEqual(await slugsBy('draft'), ['hidden-dated', 'hidden-draft', 'hidden-retracted'])
  assert.deepEqual(await slugsBy('scheduled'), ['hidden-future', 'hidden-scheduled'])
  assert.deepEqual(await slugsBy('published'), ['visible'])
}

test('drafts and future posts are in no public output (SQLite)', async () => {
  await leakChecks(await createTestDb())
})

describe('Postgres', () => {
  let postgres: Awaited<ReturnType<typeof startPostgres>>
  before(async () => {
    postgres = await startPostgres()
  })
  after(async () => await postgres?.stop())

  test('drafts and future posts are in no public output', async () => {
    await leakChecks(await postgres.open('leaks'))
  })
})

test('a scheduled post is public once its time passes, with nothing running in between', async (t) => {
  const start = Date.parse('2027-03-01T10:00:00.000Z')
  t.mock.timers.enable({ apis: ['Date'], now: start })
  const kysely = await createTestDb()
  const post = await published(kysely, 'later', { tags: ['soon'], originalPath: '/later' }, '2027-03-01T11:00:00Z')
  assert.equal(post.status, 'scheduled')
  assert.equal(post.publishedAt, '2027-03-01T11:00:00.000Z')
  const stored = () => kysely.selectFrom('blogPost').select(['status', 'updatedAt']).executeTakeFirstOrThrow()
  const before = await stored()

  t.mock.timers.setTime(start + HOUR - 1)
  assert.equal((await call(listPublishedPosts, kysely, {})).total, 0)
  assert.equal((await call(listTags, kysely, {})).total, 0)

  t.mock.timers.setTime(start + HOUR)
  assert.equal((await call(listPublishedPosts, kysely, {})).total, 1)
  assert.equal((await call(getPublishedPost, kysely, { originalPath: '/later' })).slug, 'later')
  assert.deepEqual((await call(listTags, kysely, {})).tags, [{ tag: 'soon', count: 1 }])
  assert.ok((await call(getRssFeed, kysely, {})).content.includes('<item>'))
  assert.equal((await call(getPost, kysely, { id: post.id })).status, 'published')
  assert.deepEqual(await stored(), before, 'reading changed nothing')
})

test('publish, back-date, republish and unpublish', async () => {
  const kysely = await createTestDb()
  const post = await draft(kysely, 'cycle')
  assert.deepEqual([post.status, post.publishedAt], ['draft', null])

  const live = await call(publishPost, kysely, { id: post.id, publishedAt: '2020-05-04T08:00:00Z' })
  assert.deepEqual([live.status, live.publishedAt], ['published', '2020-05-04T08:00:00.000Z'])
  assert.equal((await call(publishPost, kysely, { id: post.id })).publishedAt, live.publishedAt, 'a public post keeps its date')

  const edited = await call(updatePost, kysely, { id: post.id, title: 'Edited' })
  assert.deepEqual([edited.status, edited.publishedAt], ['published', live.publishedAt])

  const back = await call(unpublishPost, kysely, { id: post.id })
  assert.deepEqual([back.status, back.publishedAt], ['draft', null])

  const later = await call(publishPost, kysely, { id: post.id, publishedAt: at(HOUR) })
  assert.equal(later.status, 'scheduled')
  const now = await call(publishPost, kysely, { id: post.id })
  assert.equal(now.status, 'published', 'publishing a scheduled post without a date publishes it now')
  assert.ok(now.publishedAt! <= at(0))

  assert.equal(await refusal(call(publishPost, kysely, { id: 'missing' })), NOT_FOUND)
  assert.equal(await refusal(call(unpublishPost, kysely, { id: 'missing' })), NOT_FOUND)
})
