import assert from 'node:assert/strict'
import { pikkuSessionlessFunc } from '#pikku/function'

export type TestFsomeInput = {}
export type TestFsomeOutput = { passed: number; failed: string[] }

type Call = { url: string; init: RequestInit }

export const testFsome = pikkuSessionlessFunc<TestFsomeInput, TestFsomeOutput>({
  expose: true,
  func: async (_services, _data, { rpc }) => {
    let passed = 0
    const failed: string[] = []
    const realFetch = globalThis.fetch

    // Every request is answered here, so the tests need no key and spend no credits.
    const run = async (name: string, answer: unknown, status: number, fn: (calls: Call[]) => Promise<void>) => {
      const calls: Call[] = []
      globalThis.fetch = (async (url: unknown, init: RequestInit = {}) => {
        calls.push({ url: String(url), init })
        return new Response(JSON.stringify(answer), { status })
      }) as typeof fetch
      try {
        await fn(calls)
        passed++
      } catch (e: any) {
        failed.push(`${name}: ${e.message}`)
      } finally {
        globalThis.fetch = realFetch
      }
    }
    const body = (call: Call) => JSON.parse(String(call.init.body))

    const search = { filters: { keywords: ['robotics'] }, limit: 5 }
    for (const [name, table, invoke] of [
      ['contactsSearch', 'contacts', () => rpc.invoke('fsome:contactsSearch', search)],
      ['companiesSearch', 'companies', () => rpc.invoke('fsome:companiesSearch', search)],
      ['fundingRoundsSearch', 'funding_rounds', () => rpc.invoke('fsome:fundingRoundsSearch', search)],
    ] as const) {
      await run(name, { data: [{ id: 1, logo_url: 'x' }], has_more: true, next_cursor: 'c' }, 200, async (calls) => {
        assert.deepEqual(await invoke(), { data: [{ id: 1 }], has_more: true, next_cursor: 'c' })
        assert.equal(calls[0].url, `https://fsome.com/api/v2/${table}/search`)
        assert.deepEqual(body(calls[0]), search)
        assert.equal(new Headers(calls[0].init.headers).get('authorization'), 'Bearer test-key')
      })
    }

    await run('a search without a filter is refused', {}, 200, async (calls) => {
      await assert.rejects(rpc.invoke('fsome:contactsSearch', { filters: {}, limit: 5 }))
      assert.equal(calls.length, 0)
    })

    await run('contactEnrich', { found: true, name: 'Jane Doe' }, 200, async (calls) => {
      const result = await rpc.invoke('fsome:contactEnrich', { name: 'Jane Doe', domain: 'example.com' })
      assert.equal(result.record?.name, 'Jane Doe')
      assert.deepEqual(body(calls[0]), { name: 'Jane Doe', domain: 'example.com', allow_empty: true })
    })

    await run('companyEnrich without a match', { found: false }, 200, async () => {
      assert.deepEqual(await rpc.invoke('fsome:companyEnrich', { domain: 'example.com' }), { found: false, record: null })
    })

    await run('usageGet', { records_left: 3 }, 200, async (calls) => {
      assert.deepEqual(await rpc.invoke('fsome:usageGet', {}), { records_left: 3 })
      assert.equal(calls[0].init.method, 'GET')
    })

    await run('an API error is explained without the key', { detail: 'Unknown key' }, 401, async () => {
      await assert.rejects(rpc.invoke('fsome:usageGet', {}), (e: Error) => {
        assert.match(e.message, /Unknown key/)
        assert.doesNotMatch(e.message, /test-key/)
        return true
      })
    })

    return { passed, failed }
  },
})
