import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sql } from 'kysely'
import { fixtureCatalog, languageModelMeter } from '@pikku/addon-ai'
import { createGateway } from '@pikku/addon-ai/database'
import {
  database,
  configure,
  request,
  route,
  targets,
  terminal,
  installation,
} from './fixture.js'

const rule = {
  id: 'daily',
  period: '1d',
  model: request.model,
  enforcement: 'settled',
  limitMicros: 180,
  maxConcurrent: 2,
} as const
const status = { model: request.model }
const command = { idempotencyKey: 'daily', rule }
const intent = { idempotencyKey: 'first', fingerprint: '9'.repeat(64) }
for (const dialect of targets) {
  test(
    dialect +
      ' — a settled call is charged once, pins prices, exhausts just one allowance and never persists a token',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account, token } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      await account.createBudget(command)
      await account.createBudget(command)
      await other.createBudget(command)
      await assert.rejects(
        account.createBudget({
          ...command,
          rule: { ...rule, limitMicros: 900 },
        }),
        { code: 'idempotency_conflict' }
      )
      await account.putRoute({
        route: { ...route, id: 'independent', mode: 'local', payer: 'local' },
        idempotencyKey: 'other',
        expectedRevision: 0,
      })
      const meter = languageModelMeter(account, () => intent)
      const active = await meter.authorize(request)
      await active.beforeDispatch()
      const changed = structuredClone(fixtureCatalog)
      changed.version = 'v2'
      changed.entries[0]!.rates.input = '100'
      await account.importPrices({
        idempotencyKey: 'changed',
        snapshot: changed,
      })
      await account.activatePrices({
        idempotencyKey: 'activate2',
        version: changed.version,
        expectedVersion: fixtureCatalog.version,
      })
      assert.deepEqual(await active.settle(terminal), { costMicros: 180 })
      assert.deepEqual(await active.settle(terminal), { costMicros: 180 })
      await assert.rejects(
        active.settle({ ...terminal, providerRequestId: 'different' }),
        { code: 'idempotency_conflict' }
      )
      await assert.rejects(meter.authorize(request), { code: 'attempt_exists' })
      await assert.rejects(
        account.admit(request, { ...intent, fingerprint: '1'.repeat(64) }),
        { code: 'idempotency_conflict' }
      )
      await assert.rejects(account.admit(request, {}), {
        code: 'budget_exhausted',
      })
      const current = await account.getBudgetStatus(status)
      assert.equal(current.eligible, false)
      assert.equal(current.limits[0]?.remainingMicros, 0)
      assert.equal(current.limits[0]?.settledMicros, 180)
      assert.equal((await other.getBudgetStatus(status)).eligible, true)
      assert.equal(
        (await account.getBudgetStatus({ model: 'independent' })).eligible,
        true
      )
      const events = await db.selectFrom('aiEvent').selectAll().execute()
      assert.equal(events.length, 1)
      assert.equal(
        JSON.parse(events[0]!.payload).priceVersion,
        fixtureCatalog.version
      )
      assert.equal(JSON.parse(events[0]!.payload).providerCostMicros, 180)
      for (const name of [
        'aiEvent',
        'aiKey',
        'aiLease',
        'aiAttempt',
        'aiCommand',
      ] as const) {
        const rows = await db.selectFrom(name).selectAll().execute()
        assert.ok(rows.length > 0)
        assert.equal(JSON.stringify(rows).includes(token), false)
      }
      assert.equal(
        (await createGateway(db, installation).connect(token)).session.userId,
        'owner'
      )
      await assert.rejects(
        createGateway(db, { ...installation, writerId: 'old' }).connect(token),
        { code: 'writer_fenced' }
      )
    }
  )
  test(
    dialect +
      ' — force a failure while publishing and recover without a partial debit or missing delivery',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account } = await configure(gateway)
      await account.createBudget({
        idempotencyKey: 'shared',
        rule: { ...rule, enforcement: 'reserved', limitMicros: 360 },
      })
      await account.putWebhook({
        id: 'usage',
        destinationRef: 'billing',
        events: ['usage.settled'],
        idempotencyKey: 'hook',
        expectedRevision: 0,
      })
      const call = await account.admit(request, intent)
      await account.beforeDispatch(call, 100)
      await assert.rejects(account.beforeDispatch(call), {
        code: 'attempt_exists',
      })
      assert.equal(
        (await account.getBudgetStatus(status)).limits[0]?.heldMicros,
        360
      )
      await assert.rejects(account.admit(request, {}), {
        code: 'budget_exhausted',
      })
      // A database constraint aborts the last write of the settlement transaction.
      await sql`create unique index inject_failure on ai_publication ((1))`.execute(
        db
      )
      await account.putWebhook({
        id: 'second',
        destinationRef: 'audit',
        events: ['usage.settled'],
        idempotencyKey: 'hook-2',
        expectedRevision: 0,
      })
      await assert.rejects(account.commit(call, terminal), /unique/i)
      const limit = (await account.getBudgetStatus(status)).limits[0]!
      assert.equal(limit.heldMicros, 360)
      assert.equal(limit.settledMicros, 0)
      assert.equal(
        (await db.selectFrom('aiEvent').selectAll().execute()).length,
        0
      )
      assert.equal(
        (await db.selectFrom('aiPublication').selectAll().execute()).length,
        0
      )
      assert.equal(
        (await db.selectFrom('aiAttempt').selectAll().executeTakeFirstOrThrow())
          .state,
        'dispatched'
      )
      await sql`drop index inject_failure`.execute(db)
      await account.commit(call, terminal)
      assert.equal(
        (await db.selectFrom('aiEvent').selectAll().execute()).length,
        1
      )
      assert.equal(
        (await db.selectFrom('aiPublication').selectAll().execute()).length,
        2
      )
      assert.equal(
        (await account.getBudgetStatus(status)).limits[0]?.heldMicros,
        0
      )
    }
  )
}

for (const dialect of targets) {
  test(
    dialect +
      ' — a second public alias cannot evade a model allowance, even after a route edit',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      const alias = { ...route, id: 'second-name' }
      await account.putRoute({
        idempotencyKey: 'alias',
        expectedRevision: 0,
        route: alias,
      })
      const call = await account.admit({ ...request, model: alias.id }, {})
      await account.beforeDispatch(call, 100)
      await account.commit(call, terminal)
      await account.createBudget(command)
      await assert.rejects(account.admit(request, {}), {
        code: 'budget_exhausted',
      })
      await assert.rejects(account.admit({ ...request, model: alias.id }, {}), {
        code: 'budget_exhausted',
      })
      await account.putRoute({
        idempotencyKey: 'moved',
        expectedRevision: 1,
        route: { ...route, upstreamModel: 'moved' },
      })
      await assert.rejects(account.admit({ ...request, model: alias.id }, {}), {
        code: 'budget_exhausted',
      })
    }
  )
  test(
    dialect +
      ' — expiry before dispatch releases the entire reservation, ambiguous acceptance retains it',
    async (t) => {
      const { db, gateway } = await database(t, dialect)
      const { token } = await configure(gateway)
      let now = Date.UTC(2026, 1, 1)
      const account = await createGateway(db, {
        ...installation,
        now: () => now,
      }).connect(token)
      await account.createBudget({
        idempotencyKey: 'hold',
        rule: { ...rule, enforcement: 'reserved', limitMicros: 360 },
      })
      const call = await account.admit(request, {})
      now += route.timeoutMs
      await assert.rejects(account.beforeDispatch(call), {
        code: 'attempt_fenced',
      })
      const release = await account.commit(call, {
        outcome: 'cancelled',
        dispatched: false,
      })
      assert.equal(release.status, 'not_dispatched')
      assert.equal(
        (await account.getBudgetStatus(status)).limits[0]?.heldMicros,
        0
      )
      const ambiguous = await account.admit(request, {})
      await account.beforeDispatch(ambiguous, 100)
      const incomplete = await account.commit(ambiguous, {
        outcome: 'cancelled',
        dispatched: true,
      })
      assert.equal(incomplete.status, 'unresolved')
      now += 86400001
      assert.equal(
        (await account.getBudgetStatus(status)).limits[0]?.heldMicros,
        360
      )
      await assert.rejects(account.admit(request, {}), {
        code: 'budget_exhausted',
      })
    }
  )
  test(
    dialect +
      ' — unsupported evidence is not persisted as a cost, a prompt or a partial debit',
    async (t) => {
      const { db, gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      for (const evidence of [
        { ...terminal, reportedCost: 'private-output' },
        { ...terminal, extra: 'private-output' },
        {
          ...terminal,
          usage: { ...terminal.usage!, inputTokens: Number.MAX_SAFE_INTEGER },
        },
      ]) {
        const attempt = await account.admit(request, {})
        await account.beforeDispatch(attempt)
        const result = await account.commit(attempt, evidence)
        assert.equal(result.status, 'unresolved')
      }
      for (const name of ['aiEvent', 'aiAttempt'] as const) {
        const rows = await db.selectFrom(name).selectAll().execute()
        assert.equal(rows.length, 3)
        assert.doesNotMatch(JSON.stringify(rows), /private-output/)
      }
    }
  )
  test(
    dialect +
      ' — a foreign session, manipulated price and forged fence cannot select a debit',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      const call = await account.admit(request, {})
      await assert.rejects(account.commit(call, terminal), {
        code: 'attempt_fenced',
      })
      await assert.rejects(other.beforeDispatch(call), {
        code: 'attempt_fenced',
      })
      await account.beforeDispatch(call, 100)
      await assert.rejects(other.commit(call, terminal), {
        code: 'attempt_fenced',
      })
      await assert.rejects(account.commit({ ...call, fence: 0 }, terminal), {
        code: 'attempt_fenced',
      })
      const forged = structuredClone(call)
      forged.price.entries[0]!.rates.output = '99'
      assert.equal(
        (await account.commit(forged, terminal)).providerCostMicros,
        180
      )
    }
  )
}
