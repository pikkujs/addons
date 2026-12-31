import { afterAll, describe, expect, test } from 'bun:test'
import { Redis } from 'ioredis'
import { createPlatformServices, serverLifecycle } from '../../src/platform-services.js'

const context = { requiredServices: [] }
const port = process.env.VALKEY_PORT
const adminPassword = process.env.VALKEY_ADMIN_PASSWORD ?? ''
const url = (user: string, password: string, db: number) => `redis://${user}:${password}@127.0.0.1:${port}/${db}`

type Cache = { get(key: string): Promise<unknown>; set(key: string, value: unknown, options: { ttl: number }): Promise<void>; del(key: string): Promise<void> }
type Limiter = { hit(key: string, limit: number, windowMs: number, scope?: string): Promise<{ allowed: boolean }>; refusals(options: { since: number }): Promise<{ scope: string; count: number }[]> }
type Hosted = { cache?: Cache; rateLimitService?: Limiter; valkey?: Redis }
const opened: Hosted[] = []
const host = async (env: Record<string, string>) => {
  const hosted = (await createPlatformServices(env, {} as never, context)) as Hosted
  opened.push(hosted)
  return hosted
}
const admin = () => new Redis({ port: Number(port), username: 'admin', password: adminPassword, lazyConnect: false })

afterAll(async () => {
  for (const hosted of opened) hosted.valkey?.disconnect()
})

describe('@pikku/addon-valkey/platform-services', () => {
  test('without VALKEY_URL it returns nothing, so the app keeps what it has', async () => {
    expect(await createPlatformServices({}, {} as never, context)).toEqual({})
  })

  test('a server that is not answering still lets the app start; its calls then fail', async () => {
    const started = Date.now()
    const { cache, rateLimitService, valkey } = await host({ VALKEY_URL: 'redis://u:p@127.0.0.1:1/3' })
    expect(Date.now() - started).toBeLessThan(5000)
    await expect(cache!.get('k')).rejects.toThrow()
    await expect(rateLimitService!.hit('k', 1, 60_000)).rejects.toThrow()
    valkey!.disconnect()
  })
})

describe.skipIf(!port)('on a Valkey that gives each stage its own database', () => {
  test("the cache is Pikku's RedisCacheService in the URL's database", async () => {
    const { cache } = await host({ VALKEY_URL: url('stage-one', 'one-pw', 1) })
    await cache!.set('note', { title: 'hello' }, { ttl: 120 })
    expect(await cache!.get('note')).toEqual({ title: 'hello' })
    const server = admin()
    await server.select(1)
    expect(await server.keys('*')).toEqual(['pikku:cache:note'])
    expect(await server.ttl('pikku:cache:note')).toBeGreaterThan(60)
    await server.select(2)
    expect(await server.keys('*')).toEqual([])
    server.disconnect()
    await cache!.del('note')
    expect(await cache!.get('note')).toBeUndefined()
  })

  test("two stages use the same keys without seeing each other's values", async () => {
    const one = (await host({ VALKEY_URL: url('stage-one', 'one-pw', 1) })).cache!
    const two = (await host({ VALKEY_URL: url('stage-two', 'two-pw', 2) })).cache!
    await one.set('shared', 'one', { ttl: 120 })
    await two.set('shared', 'two', { ttl: 120 })
    expect(await one.get('shared')).toBe('one')
    expect(await two.get('shared')).toBe('two')
  })

  test('two processes of a stage count one rate limit together, and another stage has its own', async () => {
    const env = { VALKEY_URL: url('stage-one', 'one-pw', 1) }
    const first = (await host(env)).rateLimitService!
    const second = (await host(env)).rateLimitService!
    const other = (await host({ VALKEY_URL: url('stage-two', 'two-pw', 2) })).rateLimitService!
    expect((await first.hit('caller', 2, 60_000)).allowed).toBe(true)
    expect((await second.hit('caller', 2, 60_000)).allowed).toBe(true)
    expect((await first.hit('caller', 2, 60_000)).allowed).toBe(false)
    expect((await other.hit('caller', 2, 60_000)).allowed).toBe(true)
  })

  test('what a limit turned away is counted, for this stage alone', async () => {
    const since = Date.now() - 60_000
    const one = (await host({ VALKEY_URL: url('stage-one', 'one-pw', 1) })).rateLimitService!
    const two = (await host({ VALKEY_URL: url('stage-two', 'two-pw', 2) })).rateLimitService!
    for (let n = 0; n < 3; n++) await one.hit('someone', 1, 60_000, 'signIn')
    await two.hit('someone', 1, 60_000, 'signIn')
    expect(await one.refusals({ since })).toEqual([expect.objectContaining({ scope: 'signIn', count: 2 })])
    expect(await two.refusals({ since })).toEqual([])
  })

  test("a stage's login cannot reach another stage's database", async () => {
    const { valkey } = await host({ VALKEY_URL: url('stage-one', 'one-pw', 2) })
    await expect(valkey!.get('pikku:cache:shared')).rejects.toThrow()
    const own = (await host({ VALKEY_URL: url('stage-one', 'one-pw', 1) })).valkey!
    await expect(own.select(2)).rejects.toThrow(/NOPERM/)
    await expect(own.call('MOVE', 'pikku:cache:shared', '2')).rejects.toThrow(/NOPERM/)
    expect((await own.scan(0, 'MATCH', '*:shared', 'COUNT', 1000))[1]).toEqual(['pikku:cache:shared'])
  })

  test('the lifecycle closes the connection after the app has stopped', async () => {
    const hosted = await host({ VALKEY_URL: url('stage-two', 'two-pw', 2) })
    expect(hosted.valkey!.status).toBe('ready')
    const ended = new Promise((resolve) => hosted.valkey!.once('end', resolve))
    await serverLifecycle.afterStop!(hosted as never)
    await ended
    expect(hosted.valkey!.status).toBe('end')
  })

  test('the lifecycle does nothing when there was no VALKEY_URL', async () => {
    await serverLifecycle.afterStop!({} as never)
  })
})
