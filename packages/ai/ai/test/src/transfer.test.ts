import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGateway } from '@pikku/addon-ai/database'
import {
  database,
  configure,
  targets,
  installation,
  request,
  terminal,
  route,
} from './fixture.js'

const input = {
  model: request.model,
  stream: false,
  tools: false,
  structuredOutput: false,
  endpoint: 'chat',
} as const
const options = {
  idempotencyKey: 'client-request',
  fingerprint: 'd'.repeat(64),
}
const command = {
  nextWriterId: 'remote-1',
  reason: 'Switch to standalone',
  idempotencyKey: 'handoff-1',
}

for (const dialect of targets) {
  test(
    dialect +
      ' — a client alias pins its target atomically, concurrent retries receive only their own receipt',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account, token } = await configure(gateway)
      const peer = await gateway.connect(token)
      const results = await Promise.all([
        account.admitModel(input, options),
        peer.admitModel(input, options),
      ])
      const first = results.find((r) => r.kind === 'admitted')!
      const pending = results.find((r) => r.kind === 'receipt')!
      assert.equal(first.attempt.price.route.upstreamModel, 'sample')
      assert.deepEqual(pending, {
        kind: 'receipt',
        requestId: first.requestId,
        attemptId: first.attempt.id,
        state: 'admitted',
        costMicros: null,
      })
      await account.beforeDispatch(first.attempt, 100)
      await account.commit(first.attempt, terminal)
      const retry = await peer.admitModel(input, options)
      assert.deepEqual(retry, { ...pending, state: 'settled', costMicros: 180 })
      assert.equal(
        (await account.listUsageEvents({})).items[0]?.requestId,
        first.requestId
      )
      await assert.rejects(
        peer.admitModel(input, { ...options, fingerprint: 'e'.repeat(64) }),
        { code: 'idempotency_conflict' }
      )
      await assert.rejects(
        peer.admitModel({ ...input, stream: true }, options),
        { code: 'idempotency_conflict' }
      )
      await assert.rejects(
        peer.admitModel(
          { ...input, provider: request.provider } as typeof input,
          {}
        )
      )
      await assert.rejects(peer.admitModel({ ...input, tools: true }, {}), {
        code: 'unsupported_capability',
      })
      await account.putRoute({
        route: { ...route, credentialRef: 'new' },
        expectedRevision: 1,
        idempotencyKey: 'retarget',
      })
      assert.deepEqual(await peer.admitModel(input, options), retry)
      assert.equal(
        (await db.selectFrom('aiAttempt').selectAll().execute()).length,
        1
      )
      const other = await configure(gateway, 'other')
      assert.equal(
        (await other.account.admitModel(input, options)).kind,
        'admitted'
      )
    }
  )
  test(
    dialect +
      ' — checkpoint, drain, transfer and rollback fence old replicas and preserve holds, feed and publications',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account, token } = await configure(gateway)
      const unrelated = await configure(gateway, 'other')
      const remote = createGateway(db, {
        ...installation,
        writerId: command.nextWriterId,
      })
      await assert.rejects(remote.connect(token), { code: 'writer_fenced' })
      const child = await account.createKey({
        subjects: ['cli'],
        scopes: ['gateway:keys:manage'],
        authority: 'tenant',
        externalId: 'child',
        allowModels: null,
        idempotencyKey: 'issue',
      })
      await assert.rejects(gateway.writerCheckpoint(child.secret!), {
        code: 'forbidden',
      })
      await account.putWebhook({
        events: ['usage.settled', 'usage.unresolved'],
        id: 'finance',
        destinationRef: 'local',
        expectedRevision: 0,
        idempotencyKey: 'hook',
      })
      await account.createBudget({
        rule: {
          id: 'b',
          period: '1d',
          limitMicros: 5000,
          enforcement: 'reserved',
        },
        idempotencyKey: 'budget',
      })
      const initial = await gateway.writerCheckpoint(token)
      const start = await account.admit(request, {})
      await assert.rejects(
        gateway.transferWriter(token, { ...command, expected: initial }),
        { code: 'version_conflict' }
      )
      await account.beforeDispatch(start, 100)
      await assert.rejects(
        gateway.transferWriter(token, { ...command, expected: initial }),
        { code: 'version_conflict' }
      )
      await account.commit(start, terminal)
      const feed = await account.listUsageEvents({})
      const pending = await account.admit(request, {})
      await account.beforeDispatch(pending, 100)
      await account.commit(pending, { outcome: 'unresolved', dispatched: true })
      const before = await account.getBudgetStatus({ model: request.model })
      const health = await account.accountingHealth()
      assert.equal(health.pendingPublications, 2)
      assert.equal(health.heldMicros, 360)
      await assert.rejects(
        gateway.transferWriter(token, { ...command, expected: initial }),
        { code: 'version_conflict' }
      )
      const expected = await gateway.writerCheckpoint(token)
      await assert.rejects(
        gateway.transferWriter(unrelated.token, { ...command, expected }),
        { code: 'version_conflict' }
      )
      const transfer = await gateway.transferWriter(token, {
        ...command,
        expected,
      })
      assert.equal(transfer.writerId, 'remote-1')
      assert.equal(transfer.through, 2)
      await assert.rejects(gateway.connect(token), { code: 'writer_fenced' })
      await assert.rejects(account.commit(start, terminal), {
        code: 'writer_fenced',
      })
      await assert.rejects(account.admit(request, {}), {
        code: 'writer_fenced',
      })
      await unrelated.account.accountingHealth()
      const active = await remote.connect(token)
      assert.deepEqual(await remote.writerCheckpoint(token), transfer)
      assert.deepEqual(
        await remote.transferWriter(token, { ...command, expected }),
        transfer
      )
      const snapshot = await active.accountingHealth()
      assert.equal(snapshot.heldMicros, health.heldMicros)
      assert.equal(snapshot.pendingPublications, health.pendingPublications)
      assert.deepEqual(
        (await active.getBudgetStatus({ model: request.model })).limits,
        before.limits
      )
      const poll = await active.listUsageEvents({ after: feed.nextCursor })
      assert.equal(poll.items.length, 1)
      assert.equal(poll.items[0]?.attemptId, pending.id)
      assert.equal(active.session.ai.keyId, account.session.ai.keyId)
      const rollback = {
        ...command,
        expected: transfer,
        idempotencyKey: 'rollback',
        reason: 'Back to embedded',
      }
      await assert.rejects(
        remote.transferWriter(token, {
          ...rollback,
          nextWriterId: installation.writerId,
        }),
        { code: 'writer_fenced' }
      )
      const rolled = await remote.transferWriter(token, {
        ...rollback,
        nextWriterId: 'local-2',
      })
      const restored = createGateway(db, {
        ...installation,
        writerId: rolled.writerId,
      })
      assert.deepEqual(await restored.writerCheckpoint(token), rolled)
      await assert.rejects(remote.connect(token), { code: 'writer_fenced' })
      await assert.rejects(gateway.connect(token), { code: 'writer_fenced' })
      await assert.rejects(
        restored.transferWriter(token, { ...command, expected }),
        { code: 'writer_fenced' }
      )
      const events = await (
        await restored.connect(token)
      ).listUsageEvents({ after: poll.nextCursor })
      assert.deepEqual(events.items, [])
      const commands = await db
        .selectFrom('aiCommand')
        .selectAll()
        .where('operation', '=', 'transferWriter')
        .execute()
      assert.equal(commands.length, 2)
      assert.deepEqual(commands.map((c) => c.reason).sort(), [
        rollback.reason,
        command.reason,
      ])
    }
  )
}
