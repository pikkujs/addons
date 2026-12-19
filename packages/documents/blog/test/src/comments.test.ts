import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  approveComment,
  createComment,
  deleteComment,
  listAllComments,
  listComments,
  listPublishedPosts,
  rejectComment,
  updatePost,
} from '@pikku/addon-blog'
import { INVALID, call, comment, createTestDb, invoke, published, refusal } from './harness.js'

const CLOSED = 'ForbiddenError:COMMENTS_CLOSED'
const MISSING = 'NotFoundError:COMMENT_NOT_FOUND'
const guest = { name: 'Grace', email: 'grace@private.example', body: 'Lovely' }

test('comments are off unless a post turns them on', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'quiet')
  assert.equal((await call(listPublishedPosts, kysely, {})).posts[0]!.commentsEnabled, false)
  assert.equal(await refusal(call(createComment, kysely, { postId: post.id, ...guest })), CLOSED)
  assert.equal((await kysely.selectFrom('blogComment').selectAll().execute()).length, 0)
})

test('a comment is held until approved, and rejecting hides it again', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'talk', { commentsEnabled: true })
  const created = await invoke('createComment', createComment, kysely, { postId: post.id, ...guest })
  assert.deepEqual(Object.keys(created).sort(), ['id', 'status'])
  assert.equal(created.status, 'pending')
  const publicList = () => call(listComments, kysely, { postId: post.id })
  assert.equal((await publicList()).total, 0)

  const queue = await call(listAllComments, kysely, { status: 'pending' })
  assert.equal(queue.total, 1)
  assert.equal(queue.comments[0]!.email, guest.email)
  assert.equal(queue.comments[0]!.moderatedAt, null)

  const approved = await call(approveComment, kysely, { id: created.id })
  assert.equal(approved.status, 'approved')
  assert.ok(approved.moderatedAt)
  assert.deepEqual((await publicList()).comments.map((row) => row.name), ['Grace'])

  assert.equal((await call(rejectComment, kysely, { id: created.id })).status, 'rejected')
  assert.equal((await publicList()).total, 0)
  assert.equal((await call(listAllComments, kysely, { status: 'rejected' })).total, 1)

  assert.deepEqual(await call(deleteComment, kysely, { id: created.id }), { deleted: true })
  assert.equal((await call(listAllComments, kysely, {})).total, 0)
  for (const fn of [approveComment, rejectComment, deleteComment]) {
    assert.equal(await refusal(call(fn, kysely, { id: created.id })), MISSING)
  }
})

test('the email of a commenter is in no public output', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'private', { commentsEnabled: true })
  await comment(kysely, post.id, 'Approved Person', true)
  await comment(kysely, post.id, 'Held Person')
  const listed = await call(listComments, kysely, { postId: post.id })
  assert.equal(listed.total, 1, 'the count leaves held comments out')
  assert.deepEqual(Object.keys(listed.comments[0]!).sort(), ['body', 'createdAt', 'id', 'name'])
  assert.ok(!JSON.stringify(listed).includes('private.example'))
  assert.ok(!JSON.stringify(listed).includes('Held Person'))
})

test('a guest name cannot be an email address', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'names', { commentsEnabled: true })
  for (const name of ['grace@private.example', 'Grace ＠ home', 'Grace\nadmin', '   ']) {
    assert.equal(await refusal(call(createComment, kysely, { postId: post.id, ...guest, name })), INVALID, name)
  }
  assert.equal(await refusal(call(createComment, kysely, { postId: post.id, ...guest, body: 'a\u0000b' })), INVALID)
})

test('an unmoderated post approves at once, and turning comments off hides them all', async () => {
  const kysely = await createTestDb()
  const post = await published(kysely, 'open', { commentsEnabled: true, commentsModerated: false })
  assert.equal((await comment(kysely, post.id, 'Fast')).status, 'approved')
  assert.equal((await call(listComments, kysely, { postId: post.id })).total, 1)
  await call(updatePost, kysely, { id: post.id, commentsEnabled: false })
  assert.deepEqual(await call(listComments, kysely, { postId: post.id }), { comments: [], total: 0, limit: 50, offset: 0 })
  assert.equal(await refusal(call(createComment, kysely, { postId: post.id, ...guest })), CLOSED)
})

test('the moderation list filters by post and pages', async () => {
  const kysely = await createTestDb()
  const first = await published(kysely, 'one', { commentsEnabled: true })
  const second = await published(kysely, 'two', { commentsEnabled: true })
  for (const name of ['A', 'B', 'C']) await comment(kysely, first.id, name)
  await comment(kysely, second.id, 'D')
  const page = await call(listAllComments, kysely, { postId: first.id, limit: 2, offset: 2 })
  assert.deepEqual([page.total, page.comments.length], [3, 1])
})
