import { pikkuFunc } from '#pikku/addon/function'
import { normalizeTags } from '../../lib/input.js'
import { postColumns } from '../../lib/post-input.js'
import { PostOutput, UpdatePostInput } from '../../lib/post.schemas.js'
import { loadManagedPost, refusingDuplicates, replaceTags } from '../../lib/posts.js'

export const updatePost = pikkuFunc({
  description: 'Change fields of a post. A field left out keeps its value and null clears an optional one. Publication is not changed here',
  node: { displayName: 'Update Post', category: 'Authoring', type: 'action' },
  input: UpdatePostInput,
  output: PostOutput,
  tags: ['addon'],
  scopes: ['blog:manage'],
  expose: true,
  func: async ({ kysely }, data) => {
    const columns = postColumns(data)
    const tags = data.tags && normalizeTags(data.tags)
    const current = await loadManagedPost(kysely, data.id)
    await refusingDuplicates(
      kysely,
      {
        id: data.id,
        language: columns.language ?? current.language,
        slug: columns.slug ?? current.slug,
        originalPath: columns.originalPath,
      },
      () =>
        kysely.transaction().execute(async (trx) => {
          // The post row first: its lock makes concurrent updates replace the tags one after another.
          await trx
            .updateTable('blogPost')
            .set({ ...columns, updatedAt: new Date().toISOString() })
            .where('id', '=', data.id)
            .execute()
          if (tags) await replaceTags(trx, data.id, tags)
        })
    )
    return await loadManagedPost(kysely, data.id)
  },
})
