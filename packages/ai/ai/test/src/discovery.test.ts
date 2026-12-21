import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  configure,
  database,
  request,
  route,
  targets,
  terminal,
} from './fixture.js'

for (const dialect of targets) {
  test(
    dialect +
      ' — model and price discovery hides unavailable and blocked routes across pages',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      for (const id of ['a', 'b', 'c', 'd']) {
        await admin.putRoute({
          route: {
            ...route,
            id,
            ...(id === 'c' ? { upstreamModel: 'unknown' } : {}),
          },
          idempotencyKey: 'add-' + id,
          expectedRevision: 0,
        })
      }
      const key = await admin.createKey({
        idempotencyKey: 'read',
        externalId: 'reader',
        subjects: ['team'],
        allowModels: ['a', 'c', 'd'],
        scopes: ['gateway:models:read', 'gateway:prices:read'],
      })
      const reader = await gateway.connect(key.secret!)
      const first = await reader.listModels({ limit: 1 })
      assert.deepEqual(
        first.items.map((i) => i.id),
        ['a']
      )
      assert.equal(first.next, 'a')
      const last = await reader.listModels({ after: first.next!, limit: 1 })
      assert.deepEqual(
        last.items.map((i) => i.id),
        ['d']
      )
      assert.equal(last.next, null)
      await assert.rejects(reader.getPrice({ model: 'b' }), {
        code: 'forbidden',
      })
      await assert.rejects(reader.getModelCapabilities({ model: 'c' }), {
        code: 'price_unavailable',
      })
      await assert.rejects(reader.listRoutes({}), { code: 'forbidden' })
      assert.doesNotMatch(
        JSON.stringify(await reader.getPrice({ model: 'a' })),
        /credential|payer/
      )
      assert.ok((await admin.listPriceVersions({})).items[0]?.active)
      const disable = {
        id: 'a',
        expectedRevision: 1,
        idempotencyKey: 'disable-a',
      }
      assert.equal((await admin.disableRoute(disable)).revision, 2)
      assert.equal((await admin.getRoute({ id: 'a' })).route.enabled, false)
      await assert.rejects(
        admin.disableRoute({ ...disable, idempotencyKey: 'stale' }),
        { code: 'version_conflict' }
      )
      assert.deepEqual(
        (await reader.listModels({})).items.map((i) => i.id),
        ['d']
      )
      await assert.rejects(
        reader.estimateCost({ model: 'd', inputTokens: 101, outputTokens: 1 }),
        { code: 'invalid_request' }
      )
    }
  )
  test(
    dialect +
      ' — usage queries are time bounded, tenant scoped and grouped without leaking prompts',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      const { account: other } = await configure(gateway, 'other')
      const from = Date.now() - 100
      for (const a of [admin, other, admin]) {
        const attempt = await a.admit(request, {})
        await a.beforeDispatch(attempt, 100)
        await a.commit(attempt, terminal)
      }
      const range = {
        from,
        until: Date.now() + 1000,
        groupBy: 'model' as const,
      }
      const report = await admin.getUsageSummary(range)
      assert.equal(report.providerCostMicros, 360)
      assert.deepEqual(report.groups, [
        {
          value: request.model,
          settled: 2,
          unresolved: 0,
          inputTokens: 200,
          outputTokens: 24,
          providerCostMicros: 360,
        },
      ])
      assert.equal(
        (await admin.getUsageSummary({ ...range, model: 'other' })).settled,
        0
      )
      for (const until of [from, from - 1, from + 367 * 86400000]) {
        await assert.rejects(admin.getUsageSummary({ ...range, until }), {
          code: 'invalid_request',
        })
      }
    }
  )
}
