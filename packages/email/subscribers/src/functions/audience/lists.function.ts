import { pikkuFunc } from '#pikku/addon/function'
import { IdInput, ListListsOutput, SavedOutput, SaveListInput } from '../../lib/audience.schemas.js'
import { conflict, refuse } from '../../lib/errors.js'
import { Ok } from '../../lib/schemas.js'

export const MAX_LIST_COUNT = 200

export const listLists = pikkuFunc({
  description: 'List every subscriber list with its number of members',
  node: { displayName: 'List Lists', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  output: ListListsOutput,
  tags: ['addon'],
  func: async ({ kysely }) => {
    const lists = await kysely.selectFrom('subscribersList').selectAll().orderBy('name').limit(MAX_LIST_COUNT).execute()
    const counts = await kysely
      .selectFrom('subscribersListMember')
      .select((eb) => ['listId', eb.fn.countAll().as('members')])
      .groupBy('listId')
      .execute()
    return {
      lists: lists.map((list) => ({
        id: list.id,
        name: list.name,
        description: list.description,
        isPublic: list.isPublic === 1,
        members: Number(counts.find((count) => count.listId === list.id)?.members ?? 0),
      })),
    }
  },
})

export const saveList = pikkuFunc({
  description: 'Create or update a list. Only a public list can be joined through the public signup',
  node: { displayName: 'Save List', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: SaveListInput,
  output: SavedOutput,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    const taken = await kysely.selectFrom('subscribersList').select('id').where('name', '=', data.name).executeTakeFirst()
    if (taken && taken.id !== data.id) throw conflict('NAME_TAKEN')
    const fields = {
      name: data.name,
      ...(data.description !== undefined && { description: data.description }),
      ...(data.isPublic !== undefined && { isPublic: data.isPublic ? 1 : 0 }),
    }
    if (data.id) {
      const updated = await kysely.updateTable('subscribersList').set(fields).where('id', '=', data.id).executeTakeFirst()
      if (!updated.numUpdatedRows) throw refuse('NOT_FOUND')
      return { id: data.id }
    }
    const { total } = await kysely
      .selectFrom('subscribersList')
      .select((eb) => eb.fn.countAll().as('total'))
      .executeTakeFirstOrThrow()
    if (Number(total) >= MAX_LIST_COUNT) throw refuse('LIMIT_REACHED')
    const id = crypto.randomUUID()
    await kysely
      .insertInto('subscribersList')
      .values({ isPublic: 0, ...fields, id, createdAt: new Date().toISOString() })
      .execute()
    return { id }
  },
})

export const deleteList = pikkuFunc({
  description: 'Delete a list and its memberships. The subscribers stay',
  node: { displayName: 'Delete List', category: 'Audience', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: IdInput,
  output: Ok,
  tags: ['addon'],
  func: async ({ kysely }, data) => {
    await kysely.transaction().execute(async (trx) => {
      await trx.deleteFrom('subscribersListMember').where('listId', '=', data.id).execute()
      const deleted = await trx.deleteFrom('subscribersList').where('id', '=', data.id).executeTakeFirst()
      if (!deleted.numDeletedRows) throw refuse('NOT_FOUND')
    })
    return { ok: true }
  },
})
