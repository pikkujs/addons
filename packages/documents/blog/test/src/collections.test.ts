import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import type { CollectionListCondition, CollectionListQuery, CollectionRecord } from '@pikku/core/collections'
import { collectionHandlers } from '@pikku/addon-blog/collections'
import { collections } from '../../db/collections.js'
import { createTestDb, startPostgres, type Db } from './harness.js'

const posts = collectionHandlers.blogPost!
const comments = collectionHandlers.blogComment!
const EDITOR = { userId: 'editor-1' }

const query = (extra: Partial<CollectionListQuery> = {}): CollectionListQuery => ({ limit: 20, offset: 0, sort: [], ...extra })
const where = (column: string, value: unknown, operator: CollectionListCondition['operator'] = 'equals'): CollectionListQuery =>
  query({ filter: { column, operator, value } })

const engines: [string, () => Promise<{ db: Db; stop: () => Promise<void> }>][] = [
  ['SQLite', async () => ({ db: await createTestDb(), stop: async () => {} })],
  [
    'Postgres',
    async () => {
      const postgres = await startPostgres()
      return { db: await postgres.open('crud'), stop: postgres.stop }
    },
  ],
]

for (const [engine, open] of engines) {
  describe(`collection handlers (${engine})`, () => {
    let db: Db
    let stop: () => Promise<void>
    before(async () => ({ db, stop } = await open()))
    after(async () => await stop())

    const services = () => ({ kysely: db })
    const create = async (slug: string, extra: CollectionRecord = {}) =>
      (await posts.create!(services(), { values: { language: 'en', slug, title: `Title ${slug}`, body: 'Body', ...extra } }, EDITOR)).row as CollectionRecord
    const change = async (id: unknown, patch: CollectionRecord, expectedUpdatedAt?: string) =>
      (await posts.update!(services(), { id: String(id), patch, expectedUpdatedAt }, EDITOR)).row as CollectionRecord
    const act = async (name: string, id: unknown, input: CollectionRecord = {}) =>
      (await posts.actions![name]!(services(), { id: String(id), input }, EDITOR)).row as CollectionRecord
    const ids = async (request: CollectionListQuery) => ((await posts.list(services(), request, EDITOR)).rows as CollectionRecord[]).map((row) => row.id)

    test('there is a handler for every operation and action the collections declare', () => {
      for (const [name, collection] of Object.entries(collections as Record<string, any>)) {
        const handlers = collectionHandlers[name] as any
        for (const needed of ['list', 'get', ...(collection.create ? ['create'] : []), ...(collection.edit ? ['update'] : []), ...(collection.delete ? ['delete'] : [])]) {
          assert.equal(typeof handlers[needed], 'function', `${name}.${needed}`)
        }
        assert.deepEqual(Object.keys(handlers.actions).sort(), Object.keys(collection.actions).sort(), name)
      }
    })

    test('a new record is a draft by the signed-in user, with the markdown as written', async () => {
      const body = '# Heading  \r\n\n\ttabbed <b>raw</b> [x](javascript:1)\n\n'
      const row = await create('first', { body, tags: ['  Garden ', 'garden', 'Soil'], commentsEnabled: 1 })
      assert.equal(row.body, body)
      assert.equal(row.status, 'draft')
      assert.equal(row.authorId, 'editor-1')
      assert.deepEqual(row.tags, ['garden', 'soil'])
      assert.equal(row.commentsEnabled, 1)
      assert.equal(row.commentsModerated, 1)
      await assert.rejects(async () => await posts.create!(services(), { values: { language: 'en', slug: 'anon', title: 't', body: 'b' } }, undefined), /INVALID_INPUT/)
    })

    test('a bad or taken slug, path or language is refused', async () => {
      const taken = await create('taken', { originalPath: '/old/taken/' })
      assert.equal(taken.originalPath, '/old/taken')
      const other = await create('other')
      await assert.rejects(create('Not A Slug'), /INVALID_INPUT: slug/)
      await assert.rejects(create('taken'), /SLUG_TAKEN/)
      await assert.rejects(create('fine', { originalPath: '/old/taken' }), /PATH_TAKEN/)
      await assert.rejects(create('fine-2', { originalPath: 'https://elsewhere.example/x' }), /INVALID_INPUT: originalPath/)
      await assert.rejects(create('fine-3', { language: 'EN GB' }), /INVALID_INPUT: language/)
      await assert.rejects(create('fine-4', { coverImage: 'javascript:alert(1)' }), /INVALID_INPUT: coverImage/)
      await assert.rejects(create('fine-5', { authorName: 'me@example.com' }), /INVALID_INPUT: authorName/)
      await assert.rejects(change(other.id, { slug: 'taken' }), /SLUG_TAKEN/)
      await assert.rejects(change(other.id, { originalPath: '/old/taken' }), /PATH_TAKEN/)
      await assert.rejects(change(other.id, { language: 'nope nope' }), /INVALID_INPUT: language/)
    })

    test('an update changes only the post as it was read', async () => {
      const row = await create('versioned', { tags: ['a'] })
      await new Promise((resolve) => setTimeout(resolve, 5))
      const first = await change(row.id, { title: 'First editor' }, String(row.updatedAt))
      await assert.rejects(change(row.id, { title: 'Second editor', tags: ['b'] }, String(row.updatedAt)), /POST_CHANGED/)
      const { row: stored } = await posts.get(services(), { id: String(row.id) }, EDITOR)
      assert.deepEqual([(stored as CollectionRecord).title, (stored as CollectionRecord).tags, (stored as CollectionRecord).updatedAt], ['First editor', ['a'], first.updatedAt])
      await assert.rejects(change('missing', { title: 'x' }), /POST_NOT_FOUND/)
      await assert.rejects(change('missing', { title: 'x' }, 'v'), /POST_NOT_FOUND/)
    })

    test('publication changes through the actions, and a due scheduled post is published', async () => {
      const row = await create('scheduled')
      assert.equal((await act('publish', row.id, { publishedAt: '2999-01-01T00:00:00.000Z' })).status, 'scheduled')
      assert.ok((await ids(where('status', 'scheduled'))).includes(row.id))
      assert.ok(!(await ids(where('status', 'published'))).includes(row.id))

      // Its time passes: the stored status still says scheduled.
      await db.updateTable('blogPost').set({ publishedAt: '2020-01-01T00:00:00.000Z' }).where('id', '=', String(row.id)).execute()
      assert.ok((await ids(where('status', 'published'))).includes(row.id))
      assert.ok(!(await ids(where('status', 'scheduled'))).includes(row.id))
      assert.ok((await ids(where('status', ['published', 'draft'], 'in'))).includes(row.id))
      const either = (await ids(query({ filter: { or: [{ column: 'status', operator: 'equals', value: 'draft' }, { column: 'status', operator: 'equals', value: 'published' }] } }))) as unknown[]
      assert.ok(either.includes(row.id))
      const neither = await ids(query({ filter: { not: { column: 'status', operator: 'equals', value: 'published' } } }))
      assert.ok(!neither.includes(row.id))
      const listed = ((await posts.list(services(), query({ search: 'scheduled' }), EDITOR)).rows as CollectionRecord[])[0]!
      assert.equal(listed.status, 'published')

      const draft = await act('unpublish', row.id)
      assert.deepEqual([draft.status, draft.publishedAt], ['draft', null])
      await assert.rejects(act('publish', row.id, { publishedAt: 'tomorrow' }), /INVALID_INPUT: publishedAt/)
      await assert.rejects(act('publish', 'missing'), /POST_NOT_FOUND/)
    })

    test('a list pages, sorts and searches for the text itself', async () => {
      await create('percent', { title: '100% soil' })
      await create('plain', { title: '100 soil' })
      assert.equal((await ids(query({ search: '100%' }))).length, 1)
      const sorted = (await posts.list(services(), query({ search: 'soil', sort: [{ column: 'title', direction: 'desc' }] }), EDITOR)).rows as CollectionRecord[]
      assert.deepEqual(
        sorted.map((row) => row.title),
        [...sorted.map((row) => row.title as string)].sort().reverse()
      )
      const page = await posts.list(services(), query({ limit: 1 }), EDITOR)
      assert.deepEqual([page.rows.length, page.hasMore], [1, true])
    })

    test('deleting a post takes its tags and comments, and comments are moderated', async () => {
      const row = await create('with-comments', { tags: ['x'] })
      const id = String(row.id)
      for (const comment of ['c1', 'c2']) {
        await db
          .insertInto('blogComment')
          .values({ id: comment, postId: id, authorName: 'Vi', authorEmail: 'vi@example.com', body: comment, status: 'pending', createdAt: new Date().toISOString(), moderatedAt: null })
          .execute()
      }
      assert.equal((await comments.list(services(), where('postId', id), EDITOR)).rows.length, 2)
      const approved = (await comments.actions!.approve!(services(), { id: 'c1', input: {} }, EDITOR)).row as CollectionRecord
      assert.equal(approved.status, 'approved')
      const rejected = (await comments.actions!.reject!(services(), { id: 'c2', input: {} }, EDITOR)).row as CollectionRecord
      assert.equal(rejected.status, 'rejected')
      assert.deepEqual(await comments.delete!(services(), { id: 'c2' }, EDITOR), { removed: true })
      assert.deepEqual(await comments.delete!(services(), { id: 'c2' }, EDITOR), { removed: false })

      assert.deepEqual(await posts.delete!(services(), { id }, EDITOR), { removed: true })
      assert.deepEqual(await posts.delete!(services(), { id }, EDITOR), { removed: false })
      assert.equal((await comments.list(services(), where('postId', id), EDITOR)).rows.length, 0)
      assert.equal((await db.selectFrom('blogPostTag').selectAll().where('postId', '=', id).execute()).length, 0)
    })
  })
}
