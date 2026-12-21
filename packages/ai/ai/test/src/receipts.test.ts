import { test } from 'node:test'
import assert from 'node:assert/strict'
import { type GatewayAccount } from '@pikku/addon-ai/database'
import { database, configure, targets, terminal, request } from './fixture.js'

const evidence = { ...terminal, providerRequestId: 'provider-19' }
async function interrupted(account: GatewayAccount) {
  const a = await account.admit(request, {})
  await account.beforeDispatch(a, 100)
  await account.commit(a, { outcome: 'unresolved', dispatched: true })
  return a.id
}
function report(id: string) {
  return {
    id,
    evidence,
    action: 'settle',
    expectedRevision: 1,
    idempotencyKey: 'match-' + id,
    reason: 'Provider confirmation',
    evidenceRef: 'invoice:19',
  } as const
}
for (const dialect of targets) {
  test(
    dialect +
      ' — a provider request and a report revision can settle only once across attempts and idempotency keys',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account, token } = await configure(gateway)
      const peer = await gateway.connect(token)
      const ids = await Promise.all([interrupted(account), interrupted(peer)])
      const commands = ids.map(report)
      const results = await Promise.allSettled([
        account.reconcileAttempt(commands[0]!),
        peer.reconcileAttempt(commands[1]!),
      ])
      assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
      const won = commands[results[0]!.status === 'fulfilled' ? 0 : 1]!
      assert.equal((await peer.listUnresolvedAttempts({})).items.length, 1)
      const changes = {
        ...won,
        action: 'adjust',
        expectedRevision: 2,
        idempotencyKey: 'report-2',
        evidenceRef: 'invoice:19:2',
        evidence: {
          ...evidence,
          usage: { ...terminal.usage!, outputTokens: 4 },
        },
      } as const
      await account.reconcileAttempt(changes)
      await peer.reconcileAttempt({
        ...changes,
        expectedRevision: 3,
        evidenceRef: 'invoice:19:3',
        idempotencyKey: 'report-3',
        evidence,
      })
      await assert.rejects(
        account.reconcileAttempt({
          ...changes,
          expectedRevision: 4,
          idempotencyKey: 'copied-ref',
        }),
        { code: 'idempotency_conflict' }
      )
      assert.equal(
        (await account.listUsageEvents({})).items.filter(
          (e) => e.type === 'usage.adjusted'
        ).length,
        2
      )
      const original = (await peer.listUsageEvents({})).items.find(
        (e) => e.type === 'usage.settled'
      )!
      assert.equal(original.costSource, 'reconciled')
      assert.equal(original.calculatedCostMicros, 180)
      const other = await configure(gateway, 'b')
      await other.account.reconcileAttempt(
        report(await interrupted(other.account))
      )
    }
  )
  test(
    dialect +
      ' — repeated upstream evidence on independent dispatches remains unresolved, never double charged',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      for (const _ of [0, 1]) {
        const a = await account.admit(request, {})
        await account.beforeDispatch(a, 100)
        await account.commit(a, evidence)
      }
      const events = (await account.listUsageEvents({})).items
      assert.deepEqual(
        events.map((e) => e.type),
        ['usage.settled', 'usage.unresolved']
      )
      assert.equal(events[1]!.reason, 'provider_request_conflict')
      const operator = await account.createKey({
        idempotencyKey: 'operator',
        externalId: 'operator',
        subjects: ['operator'],
        authority: 'tenant',
        scopes: ['gateway:usage:reconcile'],
        allowModels: null,
      })
      const actor = await gateway.connect(operator.secret!)
      await assert.rejects(
        actor.reconcileAttempt(report(events[1]!.attemptId)),
        { code: 'idempotency_conflict' }
      )
    }
  )
  test(
    dialect +
      ' — a cached command receipt still requires current model and delivery authority',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      const operator = await account.createKey({
        idempotencyKey: 'operator',
        externalId: 'operator',
        subjects: ['operator'],
        authority: 'tenant',
        scopes: ['gateway:usage:reconcile', 'gateway:delivery:manage'],
        allowModels: null,
      })
      const actor = await gateway.connect(operator.secret!)
      const action = report(await interrupted(account))
      const hook = {
        id: 'finance',
        destinationRef: 'ledger',
        events: ['usage.settled'] as 'usage.settled'[],
        idempotencyKey: 'hook',
        expectedRevision: 0,
      }
      await actor.reconcileAttempt(action)
      await actor.putWebhook(hook)
      await account.applyPolicy({
        externalId: 'policy',
        subject: 'operator',
        idempotencyKey: 'narrow',
        expectedRevision: 0,
        allowModels: ['other'],
        budgets: [],
      })
      await assert.rejects(actor.reconcileAttempt(action), {
        code: 'not_found',
      })
      await assert.rejects(actor.putWebhook(hook), { code: 'forbidden' })
    }
  )
}
for (const dialect of targets) {
  test(
    dialect +
      ' — a tenant policy cannot prevent bootstrap recovery of historic work or permit fresh dispatch',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account } = await configure(gateway)
      const call = await account.admit(request, {})
      await account.beforeDispatch(call, 100)
      await account.applyPolicy({
        externalId: 'tenant-policy',
        idempotencyKey: 'policy',
        subject: 'tenant',
        allowModels: ['unrelated'],
        budgets: [],
        expectedRevision: 0,
      })
      await db
        .updateTable('aiAttempt')
        .set({ leaseUntil: 1 })
        .where('id', '=', call.id)
        .execute()
      await assert.rejects(account.admit(request, {}), { code: 'forbidden' })
      assert.equal((await account.sweepExpired({})).unresolved, 1)
      assert.equal((await account.accountingHealth()).unresolved, 1)
      assert.equal(
        (await account.listUnresolvedAttempts({})).items[0]?.id,
        call.id
      )
      await account.reconcileAttempt(report(call.id))
      assert.equal((await account.listUsageEvents({})).items.length, 2)
      await assert.rejects(account.admit(request, {}), { code: 'forbidden' })
    }
  )
}
