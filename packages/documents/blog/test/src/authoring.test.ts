import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as addon from '@pikku/addon-blog'
import {
  createPost,
  deletePost,
  getPost,
  getPublishedPost,
  listAllPosts,
  listPublishedPosts,
  listTags,
  updatePost,
} from '@pikku/addon-blog'
import { INVALID, NOT_FOUND, PATH_TAKEN, SLUG_TAKEN, call, comment, createTestDb, draft, published, refusal } from './harness.js'

const MANAGE = [
  'approveComment',
  'createPost',
  'deleteComment',
  'deletePost',
  'getPost',
  'listAllComments',
  'listAllPosts',
  'publishPost',
  'rejectComment',
  'unpublishPost',
  'updatePost',
]
const PUBLIC = ['createComment', 'getPublishedPost', 'getRssFeed', 'listComments', 'listPublishedPosts', 'listTags']

type Meta = Record<string, { scopes?: string[]; sessionless?: boolean; expose?: boolean }>
const meta: Meta = JSON.parse(readFileSync(new URL('../../.pikku/addon/function/pikku-functions-meta.gen.json', import.meta.url), 'utf8'))

test('every function is listed here as public or as behind blog:manage', () => {
  assert.deepEqual(Object.keys(addon).sort(), [...MANAGE, ...PUBLIC].sort())
  assert.deepEqual(Object.keys(meta).sort(), [...MANAGE, ...PUBLIC].sort())
})

test('every authoring and moderation function requires a session with blog:manage', () => {
  for (const name of MANAGE) {
    assert.deepEqual(meta[name]!.scopes, ['blog:manage'], name)
    assert.equal(meta[name]!.sessionless, false, `${name} requires a session`)
    assert.equal(meta[name]!.expose, true, `${name} is callable from the Studio screen once the wiring opts in`)
    assert.deepEqual((addon as unknown as Record<string, { scopes?: string[] }>)[name]!.scopes, ['blog:manage'], name)
  }
})

test('the public functions need no session; all but createComment can be exposed', () => {
  for (const name of PUBLIC) {
    assert.equal(meta[name]!.sessionless, true, name)
    assert.equal(meta[name]!.scopes, undefined, name)
    assert.equal(meta[name]!.expose, name === 'createComment' ? undefined : true, name)
  }
})

test('a new post is a draft by the session user, with comments off and moderation on', async () => {
  const kysely = await createTestDb()
  const post = await draft(kysely, 'hello', { tags: ['  Garden   Design ', 'garden design', 'Roses'] })
  assert.equal(post.authorId, 'user-secret-id-1')
  assert.equal(post.authorName, null, 'no byline is derived from the session')
  assert.equal(post.status, 'draft')
  assert.equal(post.commentsEnabled, false)
  assert.equal(post.commentsModerated, true)
  assert.deepEqual(post.tags, ['garden design', 'roses'])

  const ghost = await call(createPost, kysely, { language: 'en', slug: 'ghost', title: 't', body: '', authorId: 'someone-else' })
  assert.equal(ghost.authorId, 'someone-else')
  assert.equal(
    await refusal(call(createPost, kysely, { language: 'en', slug: 'nobody', title: 't', body: 'b' }, { userId: '' })),
    INVALID
  )
})

test('update changes only what it is given, and null clears', async () => {
  const kysely = await createTestDb()
  const post = await draft(kysely, 'first', {
    summary: 's',
    coverImage: 'https://cdn.example/a.jpg',
    authorName: 'Ada',
    originalPath: '/p/first',
    tags: ['a', 'b'],
    commentsEnabled: true,
  })
  const renamed = await call(updatePost, kysely, { id: post.id, title: 'New title' })
  assert.deepEqual({ ...renamed, updatedAt: '' }, { ...post, title: 'New title', updatedAt: '' })

  const cleared = await call(updatePost, kysely, {
    id: post.id,
    summary: null,
    coverImage: null,
    authorName: null,
    originalPath: null,
    tags: [],
    commentsEnabled: false,
    commentsModerated: false,
  })
  assert.deepEqual(
    [cleared.summary, cleared.coverImage, cleared.authorName, cleared.originalPath, cleared.tags, cleared.commentsEnabled, cleared.commentsModerated],
    [null, null, null, null, [], false, false]
  )
  assert.equal(await refusal(call(updatePost, kysely, { id: 'missing', title: 'x' })), NOT_FOUND)
})

test('a slug is unique within a language, and an original path across all posts', async () => {
  const kysely = await createTestDb()
  const first = await draft(kysely, 'about', { originalPath: '/a', tags: ['one'] })
  await draft(kysely, 'about', { language: 'de' })

  assert.equal(await refusal(draft(kysely, 'about', { tags: ['loser'] })), SLUG_TAKEN)
  assert.equal(await refusal(draft(kysely, 'other', { originalPath: '/a/' })), PATH_TAKEN)
  assert.equal(await refusal(draft(kysely, 'other', { language: 'de', originalPath: '/a' })), PATH_TAKEN)

  const second = await draft(kysely, 'second', { originalPath: '/b' })
  assert.equal(await refusal(call(updatePost, kysely, { id: second.id, slug: 'about' })), SLUG_TAKEN)
  assert.equal(await refusal(call(updatePost, kysely, { id: second.id, originalPath: '/a', tags: ['stolen'] })), PATH_TAKEN)
  assert.deepEqual((await call(getPost, kysely, { id: second.id })).tags, [], 'a refused update leaves the tags alone')

  const german = await draft(kysely, 'second', { language: 'de' })
  assert.equal(await refusal(call(updatePost, kysely, { id: german.id, language: 'en' })), SLUG_TAKEN)

  const same = await call(updatePost, kysely, { id: first.id, slug: 'about', originalPath: '/a' })
  assert.equal(same.slug, 'about', 'a post does not collide with itself')
  assert.equal((await call(listAllPosts, kysely, {})).total, 4, 'refused creates left no row')
  assert.equal((await kysely.selectFrom('blogPostTag').selectAll().where('tag', '=', 'loser').execute()).length, 0)

  // Posts without an old path do not collide with each other.
  await draft(kysely, 'no-path-1')
  await draft(kysely, 'no-path-2')
})

test('a failure that is not a duplicate is passed on unchanged', async () => {
  const kysely = await createTestDb()
  await assert.rejects(draft(kysely, 'no-language', { language: undefined as never }), (error: Error) => {
    assert.ok(!/TAKEN/.test(error.message))
    return true
  })
})

test('old links resolve whatever spelling of the path comes in', async () => {
  const kysely = await createTestDb()
  await published(kysely, 'cafe', { originalPath: '/blog/2019/caf%c3%a9-news/' })
  await published(kysely, 'query', { originalPath: '/?p=12' })
  await published(kysely, 'encoded', { originalPath: '/a%2fb' })
  for (const path of ['/blog/2019/café-news', '/blog/2019/caf%C3%A9-news', '/blog/2019/café-news///', '/blog/2019/café-news'.normalize('NFD')]) {
    assert.equal((await call(getPublishedPost, kysely, { originalPath: path })).slug, 'cafe', path)
  }
  assert.equal((await call(getPublishedPost, kysely, { originalPath: '/?p=12' })).slug, 'query')
  assert.equal((await call(getPublishedPost, kysely, { originalPath: '/a%2Fb' })).slug, 'encoded')
  assert.equal(await refusal(call(getPublishedPost, kysely, { originalPath: '/a/b' })), NOT_FOUND)
  assert.equal(await refusal(call(getPublishedPost, kysely, { originalPath: '/?p=13' })), NOT_FOUND)
})

test('a slug may use letters of any script', async () => {
  const kysely = await createTestDb()
  for (const slug of ['über-uns', 'مدونة', 'हिन्दी', '2026-in-review']) {
    await published(kysely, slug)
    assert.equal((await call(getPublishedPost, kysely, { slug, language: 'en' })).slug, slug)
  }
})

test('delete removes the post with its tags and comments', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'gone', { tags: ['x'], commentsEnabled: true })
  const kept = await published(kysely, 'kept', { tags: ['x'], commentsEnabled: true })
  await comment(kysely, post.id, 'Ada')
  await comment(kysely, kept.id, 'Bea')
  assert.deepEqual(await call(deletePost, kysely, { id: post.id }), { deleted: true })
  assert.equal(await refusal(call(deletePost, kysely, { id: post.id })), NOT_FOUND)
  assert.equal((await call(listPublishedPosts, kysely, {})).total, 1)
  assert.deepEqual((await call(listTags, kysely, {})).tags, [{ tag: 'x', count: 1 }])
  assert.deepEqual((await kysely.selectFrom('blogComment').select('authorName').execute()).map((row) => row.authorName), ['Bea'])
  assert.equal((await kysely.selectFrom('blogPostTag').selectAll().execute()).length, 1)
})
