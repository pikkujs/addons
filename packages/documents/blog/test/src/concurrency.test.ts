import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { sql } from 'kysely'
import { createPost, getPost, updatePost } from '@pikku/addon-blog'
import { PATH_TAKEN, SLUG_TAKEN, call, draft, refusal, startPostgres, type Db } from './harness.js'

const CONNECTIONS = 12

const settle = async (promises: Promise<unknown>[]) => {
  const results = await Promise.all(promises.map((promise) => refusal(promise)))
  return {
    won: results.filter((result) => result === 'accepted').length,
    lost: [...new Set(results.filter((result) => result !== 'accepted'))],
  }
}

const race = (kysely: Db, input: (index: number) => { slug: string; originalPath?: string }) =>
  settle(
    Array.from({ length: CONNECTIONS }, (_, index) =>
      call(createPost, kysely, { language: 'en', title: `t${index}`, body: 'b', tags: [`writer-${index}`], ...input(index) })
    )
  )

const count = async (kysely: Db, table: 'blogPost' | 'blogPostTag') =>
  Number((await kysely.selectFrom(table).select((eb) => eb.fn.countAll().as('n')).executeTakeFirstOrThrow()).n)

describe('Postgres, one connection per concurrent request', () => {
  let postgres: Awaited<ReturnType<typeof startPostgres>>
  before(async () => {
    postgres = await startPostgres()
  })
  after(async () => await postgres?.stop())

  test('of concurrent creates of one slug exactly one wins', async () => {
    const kysely = await postgres.open('slugs', CONNECTIONS)
    for (let round = 0; round < 5; round++) {
      const result = await race(kysely, () => ({ slug: `same-${round}` }))
      assert.deepEqual(result, { won: 1, lost: [SLUG_TAKEN] })
    }
    assert.equal(await count(kysely, 'blogPost'), 5)
    assert.equal(await count(kysely, 'blogPostTag'), 5, 'the losers left no tags')
  })

  test('of concurrent creates with one original path exactly one wins', async () => {
    const kysely = await postgres.open('paths', CONNECTIONS)
    const result = await race(kysely, (index) => ({ slug: `post-${index}`, originalPath: '/old/post' }))
    assert.deepEqual(result, { won: 1, lost: [PATH_TAKEN] })
    assert.equal(await count(kysely, 'blogPost'), 1)
  })

  test('of concurrent renames to one slug exactly one wins', async () => {
    const kysely = await postgres.open('renames', CONNECTIONS)
    const posts = []
    for (let index = 0; index < CONNECTIONS; index++) posts.push(await draft(kysely, `before-${index}`))
    const result = await settle(posts.map((post) => call(updatePost, kysely, { id: post.id, slug: 'after' })))
    assert.deepEqual(result, { won: 1, lost: [SLUG_TAKEN] })
    assert.equal((await kysely.selectFrom('blogPost').select('id').where('slug', '=', 'after').execute()).length, 1)
  })

  test('concurrent tag changes to one post all succeed and one set remains whole', async () => {
    const kysely = await postgres.open('tags', CONNECTIONS)
    const post = await draft(kysely, 'tagged', { tags: ['start'] })
    for (let round = 0; round < 5; round++) {
      const result = await settle(
        Array.from({ length: CONNECTIONS }, (_, index) =>
          call(updatePost, kysely, { id: post.id, tags: ['common', `set-${index}`] })
        )
      )
      assert.deepEqual(result, { won: CONNECTIONS, lost: [] })
      const { tags } = await call(getPost, kysely, { id: post.id })
      assert.equal(tags.length, 2, `one writer's tags, not a mix: ${tags}`)
    }
  })

  // The control: without the constraint nothing else stops a second post taking
  // the slug. If this stops duplicating, the tests above no longer show that
  // the constraint is what holds.
  test('with the unique constraint dropped the same race duplicates the slug', async () => {
    const kysely = await postgres.open('unconstrained', CONNECTIONS)
    await sql`ALTER TABLE blog_post DROP CONSTRAINT blog_post_language_slug_key`.execute(kysely)
    const result = await race(kysely, () => ({ slug: 'same' }))
    assert.equal(result.won, CONNECTIONS)
    assert.equal(await count(kysely, 'blogPost'), CONNECTIONS)
  })
})
