import { pikkuFunc } from '#pikku/addon/function'
import { IdInput, ListTagsOutput, SavedOutput, SaveTagInput } from '../../lib/audience.schemas.js'
import { conflict, refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'

export const MAX_TAG_COUNT = 500

export const listTags = pikkuFunc({
  description: 'List every tag with its number of subscribers',
  node: { displayName: 'List Tags', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  output: ListTagsOutput,
  tags: ['addon'],
  func: async ({ kysely }) => {
    const tags = await kysely.selectFrom('subscribersTag').selectAll().orderBy('name').limit(MAX_TAG_COUNT).execute()
    const counts = await kysely
      .selectFrom('subscribersSubscriberTag')
      .select((eb) => ['tagId', eb.fn.countAll().as('members')])
      .groupBy('tagId')
      .execute()
    return {
      tags: tags.map((tag) => ({
        id: tag.id,
        name: tag.name,
        members: Number(counts.find((count) => count.tagId === tag.id)?.members ?? 0),
      })),
    }
  },
})

export const saveTag = pikkuFunc({
  description: 'Create or rename a tag',
  node: { displayName: 'Save Tag', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: SaveTagInput,
  output: SavedOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const taken = await kysely.selectFrom('subscribersTag').select('id').where('name', '=', data.name).executeTakeFirst()
    if (taken && taken.id !== data.id) throw conflict('NAME_TAKEN')
    if (data.id) {
      const updated = await kysely
        .updateTable('subscribersTag')
        .set({ name: data.name })
        .where('id', '=', data.id)
        .executeTakeFirst()
      if (!updated.numUpdatedRows) throw refuse('NOT_FOUND')
      return { id: data.id }
    }
    const { total } = await kysely
      .selectFrom('subscribersTag')
      .select((eb) => eb.fn.countAll().as('total'))
      .executeTakeFirstOrThrow()
    if (Number(total) >= MAX_TAG_COUNT) throw refuse('LIMIT_REACHED')
    const id = crypto.randomUUID()
    await kysely.insertInto('subscribersTag').values({ id, name: data.name, createdAt: new Date().toISOString() }).execute()
    return { id }
  },
})

export const deleteTag = pikkuFunc({
  description: 'Delete a tag and remove it from every subscriber',
  node: { displayName: 'Delete Tag', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: IdInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    await kysely.transaction().execute(async (trx) => {
      await trx.deleteFrom('subscribersSubscriberTag').where('tagId', '=', data.id).execute()
      const deleted = await trx.deleteFrom('subscribersTag').where('id', '=', data.id).executeTakeFirst()
      if (!deleted.numDeletedRows) throw refuse('NOT_FOUND')
    })
    return { ok: true }
  },
})
