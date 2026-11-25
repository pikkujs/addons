import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import SQLite from 'better-sqlite3'
import pg from 'pg'
import { CamelCasePlugin, Kysely, PostgresDialect, SqliteDialect } from 'kysely'
import { PostgreSqlContainer } from '@testcontainers/postgresql'
import { applyPikkuSchemas } from '@pikku/kysely'
import { CFWorkerSchemaService } from '@pikku/schema-cfworker'
import type { BlogDatabase } from '@pikku/addon-blog/types'
import { approveComment, createComment, createPost, publishPost } from '@pikku/addon-blog'
import { tables } from '../../db/tables.js'

export type Db = Kysely<BlogDatabase>

/** Creates the declared tables with the compiler `pikku db generate` writes its migrations with. */
export const applySchema = async (db: Kysely<any>) => {
  await applyPikkuSchemas(db, [{ name: 'blog', tables }])
}

/**
 * A real database on the declared tables, so a test proves the declaration and
 * the Kysely types agree. The CamelCasePlugin is how a consumer maps the
 * snake_case columns onto the camelCase `BlogDatabase` interface.
 */
export const createTestDb = async (): Promise<Db> => {
  const dialect = new SqliteDialect({ database: new SQLite(':memory:') })
  await applySchema(new Kysely({ dialect }))
  return new Kysely<BlogDatabase>({ dialect, plugins: [new CamelCasePlugin()] })
}

/** A Postgres container that hands out a fresh database, with the declared tables, per name. */
export const startPostgres = async () => {
  const container = await new PostgreSqlContainer('postgres:17-alpine').start()
  const pools: pg.Pool[] = []
  return {
    open: async (name: string, connections = 12): Promise<Db> => {
      const admin = new pg.Client({ connectionString: container.getConnectionUri() })
      await admin.connect()
      await admin.query(`CREATE DATABASE ${name}`)
      await admin.end()
      const url = new URL(container.getConnectionUri())
      url.pathname = `/${name}`
      const setup = new pg.Pool({ connectionString: url.href, max: 1 })
      await applySchema(new Kysely({ dialect: new PostgresDialect({ pool: setup }) }))
      await setup.end()
      const pool = new pg.Pool({ connectionString: url.href, max: connections })
      pools.push(pool)
      return new Kysely<BlogDatabase>({ dialect: new PostgresDialect({ pool }), plugins: [new CamelCasePlugin()] })
    },
    stop: async () => {
      await Promise.all(pools.map((pool) => pool.end()))
      await container.stop()
    },
  }
}

export const SITE = {
  BLOG_SITE_URL: 'https://example.com/',
  BLOG_FEED_TITLE: 'Garden Notes',
  BLOG_FEED_DESCRIPTION: 'News from the garden',
}

type Body = (services: never, data: never, wire: never) => unknown
type Input<F extends { func: Body }> = F['func'] extends (services: never, data: infer In, wire: never) => unknown ? In : never
type Output<F extends { func: Body }> = Exclude<Awaited<ReturnType<F['func']>>, void>

interface Options {
  variables?: Record<string, string>
  userId?: string
}

/** Runs a function's body with only the services it uses. */
export const call = <F extends { func: Body }>(
  fn: F,
  kysely: Db,
  data: Input<F>,
  { variables = SITE, userId = 'user-secret-id-1' }: Options = {}
): Promise<Output<F>> =>
  (fn.func as (services: unknown, data: unknown, wire: unknown) => Promise<Output<F>>)(
    { kysely, variables: { get: (name: string) => variables[name] } },
    data,
    { session: { userId } }
  )

const validator = new CFWorkerSchemaService({ debug: () => {}, info: () => {}, warn: () => {}, error: () => {} } as never)

/** Validates against the JSON Schema `pikku all` generated, as the runtime does before a body runs. */
export const validateInput = (name: string, data: unknown): void => {
  const schemaName = `${name[0]!.toUpperCase()}${name.slice(1)}Input`
  const file = fileURLToPath(new URL(`../../.pikku/addon/schemas/schemas/${schemaName}.schema.json`, import.meta.url))
  validator.compileSchema(schemaName, JSON.parse(readFileSync(file, 'utf8')))
  validator.validateSchema(schemaName, data)
}

/** The path of a call through the runtime: schema validation, then the body. */
export const invoke = async <F extends { func: Body }>(
  name: string,
  fn: F,
  kysely: Db,
  data: unknown,
  options?: Options
): Promise<Output<F>> => {
  validateInput(name, data)
  return await call(fn, kysely, data as Input<F>, options)
}

/** The code a refusal starts with, and the class of the core error carrying it. */
export const refusal = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise
  } catch (error) {
    const { message, constructor } = error as Error
    return `${constructor.name}:${message.split(':')[0]}`
  }
  return 'accepted'
}

export const INVALID = 'UnprocessableContentError:INVALID_INPUT'
export const NOT_FOUND = 'NotFoundError:POST_NOT_FOUND'
export const SLUG_TAKEN = 'ConflictError:SLUG_TAKEN'
export const PATH_TAKEN = 'ConflictError:PATH_TAKEN'

type NewPost = Input<typeof createPost>

export const draft = (kysely: Db, slug: string, extra: Partial<NewPost> = {}) =>
  call(createPost, kysely, { language: 'en', slug, title: `Title ${slug}`, body: `Body ${slug}`, ...extra })

export const published = async (kysely: Db, slug: string, extra: Partial<NewPost> = {}, publishedAt?: string) => {
  const post = await draft(kysely, slug, extra)
  return await call(publishPost, kysely, { id: post.id, publishedAt })
}

export const comment = async (kysely: Db, postId: string, name: string, approve = false) => {
  const created = await call(createComment, kysely, {
    postId,
    name,
    email: `${name.toLowerCase().replace(/\W+/g, '.')}@private.example`,
    body: `Comment by ${name}`,
  })
  if (approve) await call(approveComment, kysely, { id: created.id })
  return created
}
