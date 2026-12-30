import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { InMemoryLeaseService } from '@pikku/core/services'
import {
  createPlatformServices,
  serverLifecycle,
} from '@pikku/addon-mongodb/platform-services'

const warnings: string[] = []
const logger = {
  info: () => {},
  debug: () => {},
  error: () => {},
  warn: (message: string) => warnings.push(message),
} as any
const context = { requiredServices: ['workflowService'] }

describe('platform services', () => {
  let mongod: MongoMemoryServer
  let env: Record<string, string>
  before(async () => {
    mongod = await MongoMemoryServer.create()
    env = { MONGODB_URL: mongod.getUri(), MONGODB_DATABASE: 'app' }
  })
  after(() => mongod?.stop())

  test('without MONGODB_URL the app keeps the storage it has', async () => {
    assert.deepEqual(await createPlatformServices({}, { logger }, context), {})
  })

  test('refuses a URL without a database', async () => {
    await assert.rejects(
      async () =>
        createPlatformServices({ MONGODB_URL: 'mongodb://u:pw@h' }, {}, context),
      (e: Error) => /MONGODB_DATABASE/.test(e.message) && !/pw/.test(e.message)
    )
  })

  test('keeps sessions, and closes its connection at the end', async () => {
    const hosted = await createPlatformServices(env, { logger }, context)
    await hosted.sessionStore!.set('user-1', { userId: 'user-1' } as any)
    assert.deepEqual(await hosted.sessionStore!.get('user-1'), {
      userId: 'user-1',
    })
    await serverLifecycle.afterStop!(hosted as any)
    await assert.rejects(async () => hosted.sessionStore!.get('user-1'))
  })

  test('without a lease service it leaves workflows alone, and says so', async () => {
    warnings.length = 0
    const hosted = await createPlatformServices(env, { logger }, context)
    assert.equal(hosted.workflowService, undefined)
    assert.equal(hosted.workflowRunService, undefined)
    assert.match(warnings.join(), /leaseService/)
    await serverLifecycle.afterStop!(hosted as any)
  })

  test('with a lease service it keeps workflow runs too', async () => {
    const leaseService = new InMemoryLeaseService()
    const hosted = await createPlatformServices(
      env,
      { logger, leaseService },
      context
    )
    assert.ok(hosted.workflowService)
    assert.deepEqual(await hosted.workflowRunService!.listRuns(), [])
    await serverLifecycle.afterStop!(hosted as any)
  })
})
