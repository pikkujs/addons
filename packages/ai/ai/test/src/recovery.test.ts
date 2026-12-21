import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGateway } from '@pikku/addon-ai/database'
import {
  database,
  targets,
  installation,
  configure,
  request,
  terminal as sampleTerminal,
  route,
} from './fixture.js'

const terminal = { ...sampleTerminal, providerRequestId: 'upstream-123' }
const rule = {
  id: 'pool',
  enforcement: 'reserved',
  period: '1mo',
  maxConcurrent: 16,
  limitMicros: 2000,
} as const
const model = { model: request.model }
const note = {
  reason: 'Checked provider receipt',
  evidenceRef: 'invoice-2026-03',
}

for (const dialect of targets) {
  test(
    dialect +
      ' — a sweeper fences abandoned attempts, releases only proven non-dispatch and retains ambiguous holds',
    async (t) => {
      const { db } = await database(t, dialect)
      let now = Date.UTC(2026, 1, 28, 23, 59, 57)
      const gw = () => createGateway(db, { ...installation, now: () => now })
      const { account, token } = await configure(gw())
      const peer = await gw().connect(token)
      await account.createBudget({ rule, idempotencyKey: 'pool' })
      const a = await account.admit(request, {})
      const b = await account.admit(request, {})
      const c = await account.admit(request, {})
      await account.beforeDispatch(b, 100)
      await account.beforeDispatch(c, 100)
      const budget = async () =>
        (await account.getBudgetStatus(model)).limits[0]!
      assert.deepEqual(await peer.sweepExpired({}), {
        released: 0,
        unresolved: 0,
      })
      now += route.timeoutMs
      assert.equal(
        (await budget()).heldMicros,
        1080,
        'calendar rollover retains the holds'
      )
      const races = await Promise.all([
        peer.sweepExpired({}),
        account.sweepExpired({}),
      ])
      assert.equal(
        races.reduce((n, r) => n + r.released, 0),
        1
      )
      assert.equal(
        races.reduce((n, r) => n + r.unresolved, 0),
        2
      )
      assert.equal((await budget()).heldMicros, 720)
      for (const attempt of [a, b, c]) {
        await assert.rejects(account.beforeDispatch(attempt, 100), {
          code: 'attempt_fenced',
        })
        await assert.rejects(account.commit(attempt, terminal), {
          code: 'attempt_fenced',
        })
      }
      const first = await peer.listUnresolvedAttempts({ limit: 1 })
      assert.equal(first.items.length, 1)
      assert.ok(first.next)
      const second = await peer.listUnresolvedAttempts({ after: first.next! })
      assert.deepEqual(
        [...first.items, ...second.items].map((r) => r.id).sort(),
        [b.id, c.id].sort()
      )
      const action = {
        ...note,
        id: b.id,
        action: 'settle',
        expectedRevision: 1,
        idempotencyKey: 'provider',
        evidence: terminal,
      } as const
      const receipt = await peer.reconcileAttempt(action)
      assert.equal(receipt.providerCostMicros, 180)
      assert.deepEqual(await account.reconcileAttempt(action), receipt)
      await assert.rejects(
        peer.reconcileAttempt({ ...action, reason: 'other' }),
        { code: 'idempotency_conflict' }
      )
      await assert.rejects(
        peer.reconcileAttempt({ ...action, idempotencyKey: 'different' }),
        { code: 'version_conflict' }
      )
      assert.equal(
        (await budget()).settledMicros,
        0,
        'attributed to the prior calendar month'
      )
      assert.equal((await budget()).heldMicros, 360)
      await account.reconcileAttempt({
        id: c.id,
        action: 'write_off',
        expectedRevision: 1,
        idempotencyKey: 'manual',
        reason: 'No meter available',
        evidenceRef: 'case-124',
      })
      assert.equal((await budget()).heldMicros, 0)
      assert.equal((await peer.listUnresolvedAttempts({})).items.length, 0)
      const feed = await account.listUsageEvents({})
      assert.deepEqual(
        feed.items.map((e) => e.type),
        [
          'usage.unresolved',
          'usage.unresolved',
          'usage.settled',
          'usage.written_off',
        ]
      )
      assert.equal(feed.items[3]?.providerCostMicros, null)
      assert.equal(feed.items[2]?.revision, 2)
      assert.equal(feed.items[2]?.admittedAt, '2026-02-28T23:59:57.000Z')
      assert.equal(feed.items[2]?.evidenceRef, note.evidenceRef)
    }
  )
  test(
    dialect +
      ' — settlement and correction use pinned prices, a single original, and signed deltas',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      await account.createBudget({ rule, idempotencyKey: 'pool' })
      const attempt = await account.admit(request, {})
      await account.beforeDispatch(attempt, 100)
      await account.commit(attempt, terminal)
      const original = (await account.listUsageEvents({})).items[0]!
      const action = {
        ...note,
        action: 'adjust',
        id: attempt.id,
        idempotencyKey: 'correction',
        expectedRevision: 1,
        evidence: {
          ...terminal,
          usage: { ...terminal.usage!, outputTokens: 4 },
        },
      } as const
      await assert.rejects(other.reconcileAttempt(action), {
        code: 'not_found',
      })
      await assert.rejects(
        account.reconcileAttempt({
          ...action,
          evidence: { ...action.evidence, providerRequestId: 'wrong' },
        }),
        { code: 'invalid_request' }
      )
      await assert.rejects(
        account.reconcileAttempt({
          ...action,
          evidence: { dispatched: true, outcome: 'unresolved' },
        }),
        { code: 'invalid_request' }
      )
      const [one, two] = await Promise.all([
        account.reconcileAttempt(action),
        account.reconcileAttempt(action),
      ])
      assert.deepEqual(one, two)
      assert.equal(one.revision, 2)
      assert.equal(one.providerCostMicros, 140)
      const adjustment = await account.reconcileAttempt({
        ...action,
        expectedRevision: 2,
        idempotencyKey: 'fix',
        evidenceRef: 'invoice-2026-03:correction',
        evidence: terminal,
      })
      assert.equal(adjustment.providerCostMicros, 180)
      const events = (await account.listUsageEvents({})).items
      assert.deepEqual(
        events.map((e) => e.type),
        ['usage.settled', 'usage.adjusted', 'usage.adjusted']
      )
      assert.deepEqual(
        events.slice(1).map((e) => [e.settlementId, e.deltaMicros]),
        [
          [original.id, -40],
          [original.id, 40],
        ]
      )
      assert.deepEqual(
        await account.getUsageEvent({ id: original.id }),
        original
      )
      assert.equal(
        (await account.getBudgetStatus(model)).limits[0]!.settledMicros,
        180
      )
      await assert.rejects(other.getUsageEvent({ id: original.id }), {
        code: 'not_found',
      })
      await assert.rejects(
        account.reconcileAttempt({
          ...action,
          action: 'settle',
          idempotencyKey: 'again',
          expectedRevision: 3,
        }),
        { code: 'version_conflict' }
      )
    }
  )
  test(
    dialect +
      ' — excluded evidence, cross-key exports and delegation cannot release an unresolved hold',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      const child = await account.createKey({
        externalId: 'child',
        idempotencyKey: 'create',
        subjects: ['team'],
        allowModels: [request.model],
        scopes: ['gateway:usage:reconcile', 'gateway:usage:export'],
      })
      const restricted = await gateway.connect(child.secret!)
      await account.createBudget({ rule, idempotencyKey: 'pool' })
      const attempt = await account.admit(request, {})
      await account.beforeDispatch(attempt, 100)
      await account.commit(attempt, {
        dispatched: true,
        outcome: 'cancelled',
        providerRequestId: 'upstream-123',
      })
      const action = {
        ...note,
        action: 'settle',
        id: attempt.id,
        idempotencyKey: 'recovered',
        expectedRevision: 1,
        evidence: terminal,
      } as const
      await assert.rejects(restricted.reconcileAttempt(action), {
        code: 'forbidden',
      })
      await assert.rejects(restricted.listUnresolvedAttempts({}), {
        code: 'forbidden',
      })
      await assert.rejects(restricted.sweepExpired({}), { code: 'forbidden' })
      assert.deepEqual((await restricted.listUsageEvents({})).items, [])
      await assert.rejects(
        restricted.listUsageEvents({ keyId: account.session.ai.keyId }),
        { code: 'forbidden' }
      )
      await assert.rejects(
        account.reconcileAttempt({
          ...action,
          evidence: { ...terminal, dispatched: false },
        }),
        { code: 'invalid_request' }
      )
      await assert.rejects(
        account.reconcileAttempt({
          ...action,
          evidence: { ...terminal, providerRequestId: undefined },
        }),
        { code: 'invalid_request' }
      )
      assert.equal(
        (await account.getBudgetStatus(model)).limits[0]!.heldMicros,
        360
      )
      await account.reconcileAttempt(action)
      assert.equal(
        (await account.getBudgetStatus(model)).limits[0]!.heldMicros,
        0
      )
    }
  )
}
