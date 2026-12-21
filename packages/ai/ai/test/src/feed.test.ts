import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGateway, type GatewayAccount } from '@pikku/addon-ai/database'
import {
  targets,
  database,
  installation,
  configure,
  request,
  terminal,
} from './fixture.js'

async function settle(account: GatewayAccount) {
  const attempt = await account.admit(request, {})
  await account.beforeDispatch(attempt, 100)
  await account.commit(attempt, terminal)
  return attempt
}

for (const dialect of targets) {
  test(
    dialect +
      ' — usage cursors bind the caller and filter, drain to one watermark and recover later commits',
    async (t) => {
      const { db } = await database(t, dialect)
      let now = Date.UTC(2026, 3, 7)
      const gateway = createGateway(db, { ...installation, now: () => now })
      const { account } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      const early = await account.admit(request, {})
      await account.beforeDispatch(early, 100)
      const first = await settle(account)
      const second = await settle(account)
      await settle(other)
      const page = await account.listUsageEvents({
        limit: 1,
        model: request.model,
      })
      assert.equal(page.items[0]?.attemptId, first.id)
      assert.equal(page.hasMore, true)
      const filter = { model: request.model, after: page.nextCursor }
      await assert.rejects(other.listUsageEvents(filter), {
        code: 'cursor_expired',
      })
      await assert.rejects(
        account.listUsageEvents({ ...filter, provider: request.provider }),
        { code: 'cursor_expired' }
      )
      await assert.rejects(account.listUsageEvents({ after: 'cur_unknown' }), {
        code: 'cursor_expired',
      })
      const viewer = await account.createKey({
        externalId: 'auditor',
        idempotencyKey: 'audit',
        subjects: ['finance'],
        allowModels: null,
        scopes: ['gateway:usage:export'],
        authority: 'tenant',
      })
      await assert.rejects(
        (await gateway.connect(viewer.secret!)).listUsageEvents(filter),
        { code: 'cursor_expired' }
      )
      await account.commit(early, terminal)
      const rest = await account.listUsageEvents(filter)
      assert.equal(rest.items.length, 1)
      assert.equal(rest.items[0]?.attemptId, second.id)
      assert.equal(rest.hasMore, false)
      const next = await account.listUsageEvents({
        model: request.model,
        after: rest.nextCursor,
      })
      assert.deepEqual(
        next.items.map((row) => row.attemptId),
        [early.id]
      )
      const exhausted = await account.listUsageEvents({
        model: request.model,
        after: next.nextCursor,
      })
      assert.equal(exhausted.hasMore, false)
      assert.equal(exhausted.items.length, 0)
      assert.equal(exhausted.nextCursor, next.nextCursor)
      assert.equal(
        (
          await account.listUsageEvents({
            from: now,
            until: now + 1,
            provider: request.provider,
            subjectId: 'owner',
          })
        ).items.length,
        3
      )
      assert.deepEqual(
        (await other.listUsageEvents({ keyId: account.session.ai.keyId }))
          .items,
        []
      )
      assert.deepEqual(
        (await account.listUsageEvents({ until: now })).items,
        []
      )
      now += 8 * 86400000
      await assert.rejects(account.listUsageEvents(filter), {
        code: 'cursor_expired',
      })
      assert.equal(
        (await account.listUsageEvents({})).items.length,
        3,
        'a fresh backfill can still read retained events'
      )
    }
  )
}

for (const dialect of targets) {
  test(
    dialect +
      ' — summaries and webhook management cannot bypass restrictions on exported models',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      const now = Date.now()
      await settle(account)
      const created = await account.createKey({
        idempotencyKey: 'limited',
        externalId: 'limited',
        subjects: ['finance'],
        authority: 'tenant',
        allowModels: ['unrelated'],
        scopes: [
          'gateway:usage:export',
          'gateway:usage:read',
          'gateway:delivery:manage',
        ],
      })
      const reader = await gateway.connect(created.secret!)
      assert.equal((await reader.listUsageEvents({})).items.length, 0)
      assert.equal(
        (
          await reader.getUsageSummary({
            from: now - 60000,
            until: now + 60000,
          })
        ).settled,
        0
      )
      await assert.rejects(
        reader.putWebhook({
          id: 'all',
          expectedRevision: 0,
          destinationRef: 'reports',
          events: ['usage.settled'],
          idempotencyKey: 'subscribe',
        }),
        { code: 'forbidden' }
      )
      await assert.rejects(reader.listDeliveries({}), { code: 'forbidden' })
    }
  )
}
