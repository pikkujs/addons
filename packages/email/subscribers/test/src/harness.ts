import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import SQLite from 'better-sqlite3'
import { CamelCasePlugin, Kysely, SqliteDialect, type Dialect } from 'kysely'
import { applyPikkuSchemas } from '@pikku/kysely'
import { rpcService } from '@pikku/core/rpc'
import {
  createMiddlewareSessionWireProps,
  InMemoryRateLimitService,
  LocalSecretService,
  LocalVariablesService,
  PikkuSessionService,
  type SendEmailInput,
  type SendEmailResult,
} from '@pikku/core/services'
import { InMemoryWorkflowService } from '@pikku/core/services/in-memory-workflow'
import { CFWorkerSchemaService } from '@pikku/schema-cfworker'
import type { CoreSingletonServices } from '@pikku/core/types'
import { pikkuState } from '@pikku/core/state'
import type { SubscribersDatabase, SubscribersEmails } from '@pikku/addon-subscribers/types'
import { tables } from '../../db/tables.js'
import { EMAILS, renderEmailTemplate } from '../.pikku/email/pikku-emails.gen.js'
import '../.pikku/pikku-bootstrap.gen.js'

export const LINK_SECRET = 'test-only-link-secret-0123456789abcdef'
export const UNSUBSCRIBE_URL = 'https://site.example/unsubscribe?lang=auto'
export const CONFIRM_URL = 'https://site.example/confirm'
export const ONE_CLICK_URL = 'https://api.site.example/unsubscribe/one-click'

const silent = () => {}
export const logger = {
  info: silent,
  warn: silent,
  error: silent,
  debug: silent,
  trace: silent,
  setLevel: silent,
} as unknown as CoreSingletonServices['logger']

/** The wiring the README gives an application: its generated templates and renderer. */
export const appEmails: SubscribersEmails = {
  templates: EMAILS,
  render: (request) => renderEmailTemplate(request as Parameters<typeof renderEmailTemplate>[0]),
}

/** Records what would be sent. Nothing leaves the process. */
export class FakeEmailService {
  sent: SendEmailInput[] = []
  /** Runs before a send is recorded; throwing refuses it. */
  before: (input: SendEmailInput) => Promise<void> | void = () => {}

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    await this.before(input)
    this.sent.push(input)
    return { messageId: `fake-${this.sent.length}` }
  }

  to(address: string) {
    return this.sent.filter((email) => email.to === address)
  }
}

export const sqliteDialect = (): Dialect => new SqliteDialect({ database: new SQLite(':memory:') })

/** Creates the declared tables with the compiler `pikku db generate` writes its migrations with. */
export const openDatabase = async (dialect: Dialect = sqliteDialect()) => {
  await applyPikkuSchemas(new Kysely<any>({ dialect }), [{ name: 'subscribers', tables }])
  return new Kysely<SubscribersDatabase>({ dialect, plugins: [new CamelCasePlugin()] })
}

export const OWNER = { userId: 'owner', scopes: ['subscribers:manage'] }

export type Invoke = (name: string, data?: unknown) => Promise<any>

export interface AppOptions {
  kysely?: Kysely<SubscribersDatabase>
  variables?: Record<string, string | undefined>
}

/** An application with the addon wired, run by the Pikku runtime: schemas, scopes and workflows included. */
export const createApp = async (options: AppOptions = {}) => {
  const kysely = options.kysely ?? (await openDatabase())
  const variables = new LocalVariablesService({
    SUBSCRIBERS_CONFIRM_URL: CONFIRM_URL,
    SUBSCRIBERS_UNSUBSCRIBE_URL: UNSUBSCRIBE_URL,
    SUBSCRIBERS_ONE_CLICK_URL: ONE_CLICK_URL,
    SUBSCRIBERS_TEST_RECIPIENT: 'owner@site.example',
    SUBSCRIBERS_FROM: 'Acme <news@site.example>',
    ...options.variables,
  })
  const secrets = new LocalSecretService(variables)
  await secrets.setSecret('SUBSCRIBERS_LINK_SECRET', LINK_SECRET)
  const mail = new FakeEmailService()
  const workflowService = new InMemoryWorkflowService()
  const services = {
    config: {},
    logger,
    variables,
    secrets,
    schema: new CFWorkerSchemaService(logger),
    kysely,
    emailService: mail,
    rateLimitService: new InMemoryRateLimitService(),
    subscribersEmails: { ...appEmails } as SubscribersEmails,
    workflowService,
  }
  pikkuState(null, 'package', 'singletonServices', services as unknown as CoreSingletonServices)
  // The runtime keeps the addon's services for the life of the process: each app here builds its own.
  pikkuState('subscribers', 'package', 'singletonServices', null as never)

  const contextFor = (session?: { userId: string; scopes?: string[] }) => {
    const sessionService = new PikkuSessionService()
    if (session) sessionService.setInitial(session)
    return () =>
      rpcService.getContextRPCService(
        services as unknown as CoreSingletonServices,
        { ...createMiddlewareSessionWireProps(sessionService) },
        { sessionService }
      ) as any
  }

  /** Server code calling a function, as the session given. */
  const as = (session?: { userId: string; scopes?: string[] }): Invoke => {
    const rpc = contextFor(session)
    return (name, data = {}) => rpc().invoke(name, data)
  }

  /** What a caller over the network gets: only what is exposed. */
  const client = (session?: { userId: string; scopes?: string[] }) => {
    const rpc = contextFor(session)
    return {
      call: ((name, data = {}) => rpc().exposed(name, data)) as Invoke,
      startWorkflow: ((name, data = {}) => rpc().exposedWorkflow.start(name, data)) as Invoke,
    }
  }

  return {
    kysely,
    mail,
    services,
    workflowService,
    anyone: as(),
    owner: as(OWNER),
    as,
    client,
  }
}

export type App = Awaited<ReturnType<typeof createApp>>

/** As if this much time had passed for everything the signup limits look at. */
export const later = async (app: Pick<App, 'kysely'>, minutes: number) => {
  const shift = (value: string | null) =>
    value === null ? null : new Date(Date.parse(value) - minutes * 60_000).toISOString()
  for (const row of await app.kysely.selectFrom('subscribersSignupLimit').selectAll().execute()) {
    await app.kysely
      .updateTable('subscribersSignupLimit')
      .set({
        windowStartedAt: shift(row.windowStartedAt)!,
        lastSentAt: shift(row.lastSentAt),
        optedOutAt: shift(row.optedOutAt),
      })
      .where('addressKey', '=', row.addressKey)
      .execute()
  }
  for (const row of await app.kysely.selectFrom('subscribersSignup').selectAll().execute()) {
    await app.kysely
      .updateTable('subscribersSignup')
      .set({ expiresAt: shift(row.expiresAt)!, createdAt: shift(row.createdAt)! })
      .where('requestId', '=', row.requestId)
      .execute()
  }
  for (const row of await app.kysely.selectFrom('subscribersSubscriber').select(['id', 'createdAt']).execute()) {
    await app.kysely
      .updateTable('subscribersSubscriber')
      .set({ createdAt: shift(row.createdAt)! })
      .where('id', '=', row.id)
      .execute()
  }
}

/** Everything the workflow store holds, as text. */
export const workflowDump = (app: App): string =>
  JSON.stringify(
    Object.values(app.workflowService as unknown as Record<string, unknown>).map((value) =>
      value instanceof Map ? [...value.entries()] : null
    )
  )

export const generatedSchema = (name: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../../.pikku/addon/schemas/schemas/${name}.schema.json`, import.meta.url)), 'utf8')
  )

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

/** The token an emailed link carries. */
export const tokenIn = (text: string | undefined): string => {
  const match = /[?&]token=([^&\s"<>]+)/.exec(text ?? '')
  if (!match) throw new Error(`no token in ${text}`)
  return decodeURIComponent(match[1]!)
}

export const makeList = async (app: App, name: string, isPublic = false): Promise<string> =>
  (await app.owner('subscribers:saveList', { name, isPublic })).id

export const makeTag = async (app: App, name: string): Promise<string> =>
  (await app.owner('subscribers:saveTag', { name })).id

/** Inserts a confirmed subscriber with memberships, past the signup flow. */
export const addConfirmed = async (
  app: Pick<App, 'kysely'>,
  email: string,
  options: { name?: string; locale?: string; listIds?: string[]; tagIds?: string[] } = {}
): Promise<string> => {
  const id = randomUUID()
  const now = new Date().toISOString()
  await app.kysely
    .insertInto('subscribersSubscriber')
    .values({
      id,
      email,
      appUserId: null,
      name: options.name ?? null,
      locale: options.locale ?? null,
      status: 'confirmed',
      consentAt: now,
      consentSource: 'test',
      createdAt: now,
      updatedAt: now,
    })
    .execute()
  for (const listId of options.listIds ?? []) {
    await app.kysely.insertInto('subscribersListMember').values({ listId, subscriberId: id }).execute()
  }
  for (const tagId of options.tagIds ?? []) {
    await app.kysely.insertInto('subscribersSubscriberTag').values({ tagId, subscriberId: id }).execute()
  }
  return id
}

export interface Selection {
  templateName?: string
  listIds?: string[]
  tagIds?: string[]
}

/** Previews a selection and returns the exact confirm a send needs. */
export const confirmFor = async (app: App, selection: Selection) => {
  const request = {
    templateName: selection.templateName ?? 'broadcast-news',
    listIds: selection.listIds ?? [],
    tagIds: selection.tagIds ?? [],
  }
  const preview = await app.owner('subscribers:previewBroadcast', request)
  return {
    ...request,
    templateVersion: preview.templateVersion as string,
    audienceHash: preview.audienceHash as string,
    confirm: true,
  }
}

/** A deploy that changes the broadcast template while the application runs. */
export const redeploy = (app: App, templateName = 'broadcast-news') => {
  const asset = appEmails.templates[templateName]!
  app.services.subscribersEmails.templates = {
    ...appEmails.templates,
    [templateName]: {
      ...asset,
      hashes: Object.fromEntries(
        Object.entries(asset.hashes).map(([locale, hashes]) => [
          locale,
          { ...hashes, contentHash: sha256(`edited ${hashes.contentHash}`) },
        ])
      ),
    },
  }
}

export const rows = (app: App, broadcastId: string) =>
  app.kysely.selectFrom('subscribersSend').selectAll().where('broadcastId', '=', broadcastId).orderBy('id').execute()
