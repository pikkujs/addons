import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { CreateCommentInput, CreateCommentOutput } from '../../lib/comment.schemas.js'
import { refuse } from '../../lib/errors.js'
import { requireDisplayName, requireText } from '../../lib/input.js'
import { requirePublicPost } from '../../lib/posts.js'

/**
 * Not `expose: true`, so wiring the addon cannot open it over `/rpc`. The
 * application calls it from a function that checks a captcha first.
 */
export const createComment = pikkuSessionlessFunc({
  description: "Leave a guest comment on a public post that has comments on. It waits for approval unless the post is unmoderated. It has no spam check of its own: verify a captcha before calling it",
  node: { displayName: 'Create Comment', category: 'Comments', type: 'action' },
  input: CreateCommentInput,
  output: CreateCommentOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const authorName = requireDisplayName(data.name, 'name')
    const body = requireText(data.body, 'body')
    const authorEmail = requireText(data.email, 'email')
    const post = await requirePublicPost(kysely, data.postId)
    if (post.commentsEnabled !== 1) throw refuse('COMMENTS_CLOSED')
    const id = crypto.randomUUID()
    const status = post.commentsModerated === 0 ? ('approved' as const) : ('pending' as const)
    await kysely
      .insertInto('blogComment')
      .values({
        id,
        postId: post.id,
        authorName,
        authorEmail,
        body,
        status,
        createdAt: new Date().toISOString(),
        moderatedAt: null,
      })
      .execute()
    return { id, status }
  },
})
