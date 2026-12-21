/**
 * The blog's side of its collections (`db/collections.ts`). The application
 * generates the functions in front of these: they check the input against the
 * collection, its scopes and the application's own checks, and audit each
 * change. The blog's rules apply here, as in the authoring functions.
 */
import type { CollectionFilterTree, CollectionHandlers, CollectionListCondition, CollectionListQuery, CollectionsHandlers } from '@pikku/core/collections'
import { sql, type Expression, type ExpressionBuilder, type SelectQueryBuilder, type SqlBool } from 'kysely'
import type { SingletonServices } from '../types/application-types.js'
import { changePost, createDraft, publish, removePost, unpublish, type DraftFields } from './lib/authoring.js'
import { moderate, removeComment } from './lib/comments.js'
import { refuse } from './lib/errors.js'
import type { WrittenFields } from './lib/post-input.js'
import { ofStatus, statusAt, tagsOf, type Db, type PostRow } from './lib/posts.js'
import { Language } from './lib/schemas.js'

type Services = Pick<SingletonServices, 'kysely'>

const OPERATORS = { equals: '=', in: 'in', gt: '>', gte: '>=', lt: '<', lte: '<=' } as const

/** A filter tree of a list request as one condition on the table. */
const filtered = (
  eb: ExpressionBuilder<any, any>,
  tree: CollectionFilterTree<CollectionListCondition>,
  status: (eb: ExpressionBuilder<any, any>, value: unknown) => Expression<SqlBool> | undefined
): Expression<SqlBool> => {
  if ('and' in tree) return eb.and(tree.and.map((child) => filtered(eb, child, status)))
  if ('or' in tree) return eb.or(tree.or.map((child) => filtered(eb, child, status)))
  if ('not' in tree) return eb.not(filtered(eb, tree.not, status))
  return (tree.column === 'status' ? status(eb, tree.value) : undefined) ?? eb(sql.ref(tree.column), OPERATORS[tree.operator], tree.value)
}

/** The search, the sort and the page of a list request, and one row more to tell whether others follow. */
const paged = async <Table extends 'blogPost' | 'blogComment', Row>(
  query: SelectQueryBuilder<any, Table, Row>,
  { search, sort, limit, offset }: CollectionListQuery,
  searched: string[],
  fallback: { column: string; direction: 'asc' | 'desc' }
): Promise<{ rows: Row[]; hasMore: boolean }> => {
  let result = query
  if (search) {
    const pattern = `%${search.replace(/[!%_]/g, '!$&')}%`
    result = result.where((eb) => eb.or(searched.map((column) => sql<boolean>`lower(${sql.ref(column)}) like lower(${pattern}) escape '!'`)))
  }
  for (const { column, direction } of sort.length ? sort : [fallback]) {
    result = result.orderBy(sql.ref(column), direction)
  }
  const rows = await result
    .orderBy(sql.ref('id'), 'asc')
    .limit(limit + 1)
    .offset(offset)
    .execute()
  return { rows: rows.slice(0, limit) as Row[], hasMore: rows.length > limit }
}

/** A post as its columns are, with the status it has now and its tags. */
const record = async (db: Db, id: string) => {
  const row = await db.selectFrom('blogPost').selectAll().where('id', '=', id).executeTakeFirst()
  if (!row) throw refuse('POST_NOT_FOUND')
  return { ...row, status: statusAt(row, new Date().toISOString()), tags: (await tagsOf(db, [id])).get(id) ?? [] }
}

/** The collection functions hold the two flags as the columns do, 0 or 1. */
const written = (values: Record<string, unknown>): WrittenFields & { tags?: string[] } => {
  const { commentsEnabled, commentsModerated, ...fields } = values
  if (typeof fields.language === 'string' && !Language.safeParse(fields.language).success) {
    throw refuse('INVALID_INPUT', 'language is a lower-case language tag, e.g. en or pt-br')
  }
  return {
    ...fields,
    ...(commentsEnabled === undefined ? {} : { commentsEnabled: commentsEnabled === 1 }),
    ...(commentsModerated === undefined ? {} : { commentsModerated: commentsModerated === 1 }),
  }
}

const blogPost: CollectionHandlers<Services> = {
  list: async ({ kysely }, request) => {
    const now = new Date().toISOString()
    let query = kysely.selectFrom('blogPost').selectAll()
    const { filter } = request
    if (filter) {
      query = query.where((eb) =>
        filtered(eb, filter, (eb, value) =>
          eb.or(([value].flat() as PostRow['status'][]).map((status) => ofStatus(eb as ExpressionBuilder<any, 'blogPost'>, status, now)))
        )
      )
    }
    const { rows, hasMore } = await paged(query, request, ['title', 'slug'], { column: 'updatedAt', direction: 'desc' })
    return { rows: rows.map((row) => ({ ...row, status: statusAt(row, now) })), hasMore }
  },
  get: async ({ kysely }, { id }) => ({ row: await record(kysely, String(id)) }),
  create: async ({ kysely }, { values }, session) => {
    if (!session?.userId) throw refuse('INVALID_INPUT', 'the session has no userId to be the author')
    const id = await createDraft(kysely, { ...(written(values) as DraftFields), authorId: session.userId })
    return { row: await record(kysely, id) }
  },
  update: async ({ kysely }, { id, patch, expectedUpdatedAt }) => {
    await changePost(kysely, String(id), written(patch), expectedUpdatedAt)
    return { row: await record(kysely, String(id)) }
  },
  delete: async ({ kysely }, { id }) => ({ removed: await removePost(kysely, String(id)) }),
  actions: {
    publish: async ({ kysely }, { id, input }) => {
      await publish(kysely, String(id), typeof input.publishedAt === 'string' ? input.publishedAt : undefined)
      return { row: await record(kysely, String(id)) }
    },
    unpublish: async ({ kysely }, { id }) => {
      await unpublish(kysely, String(id))
      return { row: await record(kysely, String(id)) }
    },
  },
}

const comment = async (db: Db, id: string) => {
  const row = await db.selectFrom('blogComment').selectAll().where('id', '=', id).executeTakeFirst()
  if (!row) throw refuse('COMMENT_NOT_FOUND')
  return row
}

const blogComment: CollectionHandlers<Services> = {
  list: async ({ kysely }, request) => {
    let query = kysely.selectFrom('blogComment').selectAll()
    const { filter } = request
    if (filter) query = query.where((eb) => filtered(eb, filter, () => undefined))
    return await paged(query, request, ['body'], { column: 'createdAt', direction: 'asc' })
  },
  get: async ({ kysely }, { id }) => ({ row: await comment(kysely, String(id)) }),
  delete: async ({ kysely }, { id }) => ({ removed: await removeComment(kysely, String(id)) }),
  actions: {
    approve: async ({ kysely }, { id }) => {
      await moderate(kysely, String(id), 'approved')
      return { row: await comment(kysely, String(id)) }
    },
    reject: async ({ kysely }, { id }) => {
      await moderate(kysely, String(id), 'rejected')
      return { row: await comment(kysely, String(id)) }
    },
  },
}

export const collectionHandlers: CollectionsHandlers<Services> = { blogPost, blogComment }
