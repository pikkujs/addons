import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createPost,
  getPublishedPost,
  listAllComments,
  listAllPosts,
  listComments,
  listPublishedPosts,
  listTags,
  publishPost,
  updatePost,
} from '@pikku/addon-blog'
import { INVALID, call, comment, createTestDb, draft, invoke, published, refusal, validateInput } from './harness.js'

const rejects = (name: string, data: unknown) => assert.throws(() => validateInput(name, data), `${name} ${JSON.stringify(data).slice(0, 80)}`)
const accepts = (name: string, data: unknown) => assert.doesNotThrow(() => validateInput(name, data), `${name} ${JSON.stringify(data).slice(0, 80)}`)

const PAGED: [string, number, Record<string, unknown>][] = [
  ['listPublishedPosts', 50, {}],
  ['listTags', 500, {}],
  ['listComments', 100, { postId: 'p' }],
  ['listAllPosts', 100, {}],
  ['listAllComments', 100, {}],
  ['getRssFeed', 50, {}],
]

test('the generated schemas bound every page size and offset', () => {
  for (const [name, max, base] of PAGED) {
    accepts(name, { ...base, limit: 1 })
    accepts(name, { ...base, limit: max })
    for (const limit of [0, -1, max + 1, 1.5, 1e9, 'all']) rejects(name, { ...base, limit })
    if (name === 'getRssFeed') continue
    accepts(name, { ...base, offset: 100_000 })
    for (const offset of [-1, 100_001, 0.5]) rejects(name, { ...base, offset })
  }
})

test('every list returns its default page and never more than asked', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'p-0', { commentsEnabled: true, commentsModerated: false })
  for (let index = 1; index < 55; index++) await published(kysely, `p-${index}`, { tags: [`t${index}`, `u${index}`, `v${index}`] })
  for (let index = 0; index < 55; index++) await comment(kysely, post.id, `C${index}`)

  const posts = await call(listPublishedPosts, kysely, {})
  assert.deepEqual([posts.posts.length, posts.total, posts.limit], [10, 55, 10])
  assert.equal((await call(listPublishedPosts, kysely, { limit: 50 })).posts.length, 50)
  const pages = []
  for (let offset = 0; offset < 55; offset += 20) pages.push(...(await call(listPublishedPosts, kysely, { limit: 20, offset })).posts)
  assert.equal(new Set(pages.map((row) => row.id)).size, 55, 'pages neither overlap nor skip')

  const tags = await call(listTags, kysely, {})
  assert.deepEqual([tags.tags.length, tags.total], [100, 162])
  assert.equal((await call(listTags, kysely, { offset: 160 })).tags.length, 2)
  assert.equal((await call(listComments, kysely, { postId: post.id })).comments.length, 50)
  assert.equal((await call(listAllComments, kysely, {})).comments.length, 50)
  assert.equal((await call(listAllPosts, kysely, {})).posts.length, 20)
})

const base = { language: 'en', slug: 'ok', title: 'Title', body: 'Body' }

test('the generated schemas hold the lengths, patterns and enums', () => {
  accepts('createPost', base)
  for (const bad of [
    { language: 'EN' },
    { language: 'english language' },
    { slug: '' },
    { slug: 'a'.repeat(201) },
    { title: '   ' },
    { title: 'a'.repeat(201) },
    { body: 'a'.repeat(200_001) },
    { summary: 'a'.repeat(1001) },
    { coverImage: 'a'.repeat(2049) },
    { authorName: 'a'.repeat(101) },
    { authorId: '' },
    { originalPath: '/'.repeat(2049) },
    { tags: Array.from({ length: 21 }, (_, index) => `t${index}`) },
    { tags: ['a'.repeat(51)] },
    { tags: [' '] },
    { status: 'published' },
    { publishedAt: '2026-01-01T00:00:00Z' },
  ]) {
    rejects('createPost', { ...base, ...bad })
  }
  rejects('createPost', { language: 'en', slug: 'ok', title: 'Title' })
  rejects('listAllPosts', { status: 'deleted' })
  rejects('listAllComments', { status: 'spam' })
  for (const publishedAt of ['tomorrow', '2026-01-01', '2026-01-01T00:00:00+02:00', '2026-02-30T00:00:00Z', '+275760-09-13T00:00:00Z']) {
    rejects('publishPost', { id: 'x', publishedAt })
  }
  const guest = { postId: 'p', name: 'Grace', email: 'g@example.com', body: 'Hi' }
  accepts('createComment', guest)
  for (const bad of [{ email: 'nope' }, { email: `${'a'.repeat(250)}@x.de` }, { name: 'a'.repeat(101) }, { body: '' }, { body: 'a'.repeat(5001) }, { status: 'approved' }]) {
    rejects('createComment', { ...guest, ...bad })
  }
})

test('rules the schema cannot carry are refused by the body with a 422', async () => {
  const kysely = await createTestDb()
  for (const bad of [
    { slug: 'Upper' },
    { slug: 'two  words' },
    { slug: 'a/b' },
    { slug: '-lead' },
    { slug: 'double--hyphen' },
    { slug: 'what?' },
    { slug: '..' },
    { slug: 'é'.normalize('NFD') },
    { title: 'line\nbreak' },
    { body: 'nul\u0000' },
    { summary: 'nul\u0000' },
    { authorName: 'ada@example.com' },
    { authorId: '  ' },
    { coverImage: 'javascript:alert(1)' },
    { coverImage: ' DATA:text/html,x' },
    { coverImage: 'a b' },
    { originalPath: 'post/x' },
    { originalPath: '//evil.example/x' },
    { originalPath: 'https://old.example/x' },
    { originalPath: '/%5Cevil.example' },
    { originalPath: '/x#y' },
    { originalPath: '/bad%zz' },
    { originalPath: '/%00' },
    { originalPath: `/${'a'.repeat(255)}` },
    { tags: ['two\nlines'] },
    { tags: ['\u0130'.repeat(50)] },
  ]) {
    assert.equal(await refusal(invoke('createPost', createPost, kysely, { ...base, ...bad })), INVALID, JSON.stringify(bad))
  }
  assert.equal((await call(listAllPosts, kysely, {})).total, 0)

  for (const coverImage of ['https://cdn.example/a.jpg', 'uploads/2026/a.jpg', '/img/a.jpg']) {
    const post = await invoke('createPost', createPost, kysely, { ...base, slug: `c-${Math.random().toString(36).slice(2)}`, coverImage })
    assert.equal(post.coverImage, coverImage)
  }
  const post = await draft(kysely, 'target')
  assert.equal(await refusal(invoke('updatePost', updatePost, kysely, { id: post.id, slug: 'Bad Slug' })), INVALID)
  assert.equal(await refusal(call(publishPost, kysely, { id: post.id, publishedAt: '2026-02-30T00:00:00Z' })), INVALID)

  for (const input of [{}, { slug: 'ok' }, { language: 'en' }, { slug: 'ok', language: 'en', originalPath: '/x' }, { originalPath: '/x', language: 'en' }]) {
    assert.equal(await refusal(invoke('getPublishedPost', getPublishedPost, kysely, input)), INVALID, JSON.stringify(input))
  }
  assert.equal(await refusal(invoke('listPublishedPosts', listPublishedPosts, kysely, { author: 'a\u0000' })), INVALID)
  assert.equal(await refusal(invoke('listPublishedPosts', listPublishedPosts, kysely, { tag: 'a\u0000' })), INVALID)
  assert.equal(await refusal(invoke('listTags', listTags, kysely, {})), 'accepted')
})
