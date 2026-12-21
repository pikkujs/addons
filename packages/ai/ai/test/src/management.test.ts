import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  configure,
  database,
  request,
  route,
  targets,
  terminal,
  installation,
} from './fixture.js'
import { createGateway } from '@pikku/addon-ai/database'
import type { GatewayAccount } from '@pikku/addon-ai/database'

export function keyCommand(id: string, subject = 'project') {
  return {
    externalId: id,
    idempotencyKey: 'create-' + id,
    subjects: [subject],
    allowModels: [request.model],
    scopes: [
      'gateway:inference:invoke',
      'gateway:budgets:read',
      'gateway:models:read',
      'gateway:usage:read',
      'gateway:prices:read',
    ] as const,
  }
}
const model = { model: request.model }
const rule = {
  id: 'daily',
  period: '1d',
  enforcement: 'settled',
  limitMicros: 180,
} as const
const policy = {
  externalId: 'project-policy',
  subject: 'project',
  idempotencyKey: 'policy',
  expectedRevision: 0,
  budgets: [rule],
}
async function spend(account: GatewayAccount) {
  const attempt = await account.admit(request, {})
  await account.beforeDispatch(attempt, 100)
  return account.commit(attempt, terminal)
}

for (const dialect of targets) {
  test(
    dialect +
      ' — a virtual key is returned once and never read back, grants are bounded and revoked calls still settle',
    async (t) => {
      const { db, gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      const one = keyCommand('worker')
      const created = await admin.createKey(one)
      assert.ok(created.secret)
      const replay = await admin.createKey(one)
      assert.equal(replay.id, created.id)
      assert.equal(replay.secret, undefined)
      await assert.rejects(
        admin.createKey({ ...one, idempotencyKey: 'different' }),
        { code: 'version_conflict' }
      )
      await assert.rejects(admin.createKey({ ...one, allowModels: [] }), {
        code: 'idempotency_conflict',
      })
      const detail = await admin.getKey({ id: created.id })
      assert.equal(detail.revision, 1)
      assert.deepEqual(detail.subjects, ['project', 'tenant'])
      assert.doesNotMatch(JSON.stringify(detail), /verifier|secret|pkai_/i)
      await assert.rejects(other.getKey({ id: created.id }), {
        code: 'not_found',
      })
      const worker = await gateway.connect(created.secret)
      await assert.rejects(worker.createKey(keyCommand('child')), {
        code: 'forbidden',
      })
      await assert.rejects(worker.getBudgetStatus({ model: 'other' }), {
        code: 'forbidden',
      })
      const call = await worker.admit(request, {})
      await worker.beforeDispatch(call, 100)
      await assert.rejects(
        admin.revokeKey({
          id: created.id,
          expectedRevision: 2,
          idempotencyKey: 'wrong',
          reason: 'invalid',
        }),
        { code: 'version_conflict' }
      )
      await admin.revokeKey({
        id: created.id,
        expectedRevision: 1,
        idempotencyKey: 'retire',
        reason: 'withdrawn',
      })
      await assert.rejects(gateway.connect(created.secret), {
        code: 'unauthorized',
      })
      await assert.rejects(worker.admit(request, {}), { code: 'unauthorized' })
      await assert.rejects(
        admin.updateKey({
          id: created.id,
          expectedRevision: 2,
          idempotencyKey: 'unrevoke',
          state: 'active',
        }),
        { code: 'version_conflict' }
      )
      assert.equal(
        (await worker.commit(call, terminal)).providerCostMicros,
        180
      )
      const event = JSON.parse(
        (
          await db
            .selectFrom('aiEvent')
            .select('payload')
            .executeTakeFirstOrThrow()
        ).payload
      )
      assert.equal(event.keyId, created.id)
      assert.equal(event.keyRevision, 1)
      const commands = await db.selectFrom('aiCommand').selectAll().execute()
      assert.doesNotMatch(JSON.stringify(commands), /pkai_/)
      assert.ok(
        commands.some(
          (c) =>
            c.operation === 'revokeKey' &&
            c.actorId === 'owner' &&
            c.reason === 'withdrawn'
        )
      )
    }
  )
  test(
    dialect +
      ' — tenant operators cannot create broader, longer lived or unbound access',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      const issuer = await admin.createKey({
        ...keyCommand('issuer'),
        expiresAt: Date.now() + 60000,
        scopes: ['gateway:keys:issue', 'gateway:inference:invoke'],
      })
      const operator = await gateway.connect(issuer.secret!)
      const child = {
        ...keyCommand('child'),
        expiresAt: Date.now() + 30000,
        scopes: ['gateway:inference:invoke'] as const,
      }
      for (const extension of [
        { subjects: ['other'] },
        { authority: 'tenant' as const },
        { allowModels: ['unapproved'] },
        { scopes: ['gateway:routes:manage'] as const },
        { expiresAt: Date.now() + 100000 },
        { agentId: 'untrusted' },
      ]) {
        await assert.rejects(operator.createKey({ ...child, ...extension }), {
          code: 'forbidden',
        })
      }
      const limited = await gateway.connect(
        (await operator.createKey(child)).secret!
      )
      await assert.rejects(limited.getBudgetStatus(model), {
        code: 'forbidden',
      })
      await spend(limited)
      await assert.rejects(
        operator.rotateKey({
          id: admin.session.ai.keyId,
          idempotencyKey: 'rotate-root',
          expectedRevision: 1,
        }),
        { code: 'forbidden' }
      )
    }
  )
  test(
    dialect +
      ' — rotation preserves allowance and a bounded overlap, then blocks both leases',
    async (t) => {
      const { db } = await database(t, dialect)
      let now = Date.UTC(2026, 1, 1)
      const gateway = createGateway(db, { ...installation, now: () => now })
      const { account: admin } = await configure(gateway)
      const original = await admin.createKey(keyCommand('one'))
      const worker = await gateway.connect(original.secret!)
      await admin.createBudget({
        idempotencyKey: 'cap',
        rule: { ...rule, keyId: original.id },
      })
      await spend(worker)
      const rotation = {
        id: original.id,
        idempotencyKey: 'rotate',
        expectedRevision: 1,
        overlapMs: 200,
      }
      const next = await admin.rotateKey(rotation)
      assert.equal((await admin.rotateKey(rotation)).secret, undefined)
      assert.notEqual(next.secret, original.secret)
      const fresh = await gateway.connect(next.secret!)
      const previous = await gateway.connect(original.secret!)
      await assert.rejects(fresh.admit(request, {}), {
        code: 'budget_exhausted',
      })
      await assert.rejects(previous.admit(request, {}), {
        code: 'budget_exhausted',
      })
      now += 200
      await assert.rejects(gateway.connect(original.secret!), {
        code: 'unauthorized',
      })
      await assert.rejects(previous.getBudgetStatus(model), {
        code: 'unauthorized',
      })
      await admin.updateKey({
        id: next.id,
        idempotencyKey: 'block',
        expectedRevision: 2,
        state: 'blocked',
      })
      await assert.rejects(fresh.getBudgetStatus(model), {
        code: 'unauthorized',
      })
      await assert.rejects(gateway.connect(next.secret!), {
        code: 'unauthorized',
      })
      await admin.updateKey({
        id: next.id,
        idempotencyKey: 'unblock',
        expectedRevision: 3,
        state: 'active',
      })
      assert.equal(
        (await (await gateway.connect(next.secret!)).getBudgetStatus(model))
          .eligible,
        false
      )
    }
  )
  test(
    dialect +
      ' — desired state keeps historical pool spend, independent subjects and other policies',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      const first = await gateway.connect(
        (await admin.createKey(keyCommand('one'))).secret!
      )
      const second = await gateway.connect(
        (await admin.createKey(keyCommand('two'))).secret!
      )
      const separate = await gateway.connect(
        (await admin.createKey(keyCommand('three', 'different'))).secret!
      )
      await spend(first)
      const applied = await admin.applyPolicy(policy)
      assert.equal(applied.revision, 1)
      assert.deepEqual(await admin.applyPolicy(policy), applied)
      await assert.rejects(second.admit(request, {}), {
        code: 'budget_exhausted',
      })
      const status = await second.getBudgetStatus(model)
      assert.equal(status.eligible, false)
      assert.deepEqual(status.limits, [])
      await spend(separate)
      await assert.rejects(
        admin.applyPolicy({
          ...policy,
          externalId: 'wrong',
          subject: 'different',
          idempotencyKey: 'wrong',
        }),
        { code: 'version_conflict' }
      )
      await assert.rejects(
        admin.applyPolicy({
          ...policy,
          idempotencyKey: 'stale',
          expectedRevision: 2,
        }),
        { code: 'version_conflict' }
      )
      await admin.applyPolicy({
        ...policy,
        expectedRevision: 1,
        idempotencyKey: 'lift',
        budgets: [{ ...rule, limitMicros: 360 }],
      })
      await spend(second)
      await assert.rejects(first.admit(request, {}), {
        code: 'budget_exhausted',
      })
      await admin.createBudget({
        idempotencyKey: 'global',
        rule: { ...rule, id: 'global', limitMicros: 540 },
      })
      await admin.applyPolicy({
        ...policy,
        expectedRevision: 2,
        idempotencyKey: 'replace',
        budgets: [],
        allowModels: [],
      })
      await assert.rejects(first.admit(request, {}), { code: 'forbidden' })
      await assert.rejects(separate.admit(request, {}), {
        code: 'budget_exhausted',
      })
      assert.equal((await admin.getBudget({ id: 'daily' })).state, 'retired')
      assert.equal((await admin.getBudget({ id: 'global' })).state, 'active')
    }
  )
  test(
    dialect +
      ' — required policies, role grants and key scope checks are independent of agent labels',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      await assert.rejects(
        admin.createKey({
          ...keyCommand('worker'),
          requirePolicies: ['project'],
        }),
        { code: 'forbidden' }
      )
      await admin.applyPolicy({ ...policy, allowModels: [route.id] })
      const issued = await admin.createKey({
        ...keyCommand('worker'),
        requirePolicies: ['project'],
        agentId: 'investigator',
        runId: 'run',
      })
      const worker = await gateway.connect(issued.secret!)
      await assert.rejects(
        worker.createBudget({ idempotencyKey: 'mine', rule }),
        { code: 'forbidden' }
      )
      await assert.rejects(worker.listKeys({}), { code: 'forbidden' })
      assert.deepEqual(
        (await worker.listModels({})).items.map((m) => m.id),
        [route.id]
      )
      assert.doesNotMatch(
        JSON.stringify(await worker.getModelCapabilities(model)),
        /credentialRef|primary|byok/
      )
      await spend(worker)
      const span = { from: Date.now() - 60000, until: Date.now() + 60000 }
      assert.deepEqual(await worker.getUsageSummary(span), {
        settled: 1,
        unresolved: 0,
        inputTokens: 100,
        outputTokens: 12,
        providerCostMicros: 180,
      })
      await assert.rejects(
        worker.getUsageSummary({ ...span, keyId: admin.session.ai.keyId }),
        { code: 'forbidden' }
      )
      assert.equal(
        (
          await worker.estimateCost({
            ...model,
            inputTokens: 100,
            outputTokens: 12,
          })
        ).upperBoundMicros,
        360
      )
    }
  )
}
for (const dialect of targets) {
  test(
    dialect +
      ' — a delegated key cannot outlive or exceed an issuer after a policy change',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      const parent = await admin.createKey({
        ...keyCommand('issuer'),
        scopes: ['gateway:keys:issue', 'gateway:inference:invoke'],
      })
      const issuer = await gateway.connect(parent.secret!)
      const delegated = await issuer.createKey({
        ...keyCommand('child'),
        scopes: ['gateway:inference:invoke'],
      })
      const child = await gateway.connect(delegated.secret!)
      const first = await child.admit(request, {})
      await child.beforeDispatch(first, 100)
      await admin.updateKey({
        id: parent.id,
        idempotencyKey: 'remove',
        expectedRevision: 1,
        allowModels: [],
      })
      await assert.rejects(child.admit(request, {}), { code: 'unauthorized' })
      await assert.rejects(gateway.connect(delegated.secret!), {
        code: 'unauthorized',
      })
      assert.equal(
        (await child.commit(first, terminal)).providerCostMicros,
        180
      )
      await admin.updateKey({
        id: parent.id,
        idempotencyKey: 'restore',
        expectedRevision: 2,
        allowModels: [request.model],
      })
      const renewed = await gateway.connect(delegated.secret!)
      await admin.createBudget({
        idempotencyKey: 'parent-limit',
        rule: { ...rule, keyId: parent.id },
      })
      await assert.rejects(renewed.admit(request, {}), { code: 'unauthorized' })
      await admin.retireBudget({
        id: rule.id,
        expectedRevision: 1,
        idempotencyKey: 'release',
        reason: 'complete',
      })
      await admin.revokeKey({
        id: parent.id,
        idempotencyKey: 'revoke-parent',
        reason: 'finish',
        expectedRevision: 3,
      })
      await assert.rejects(renewed.admit(request, {}), { code: 'unauthorized' })
      await assert.rejects(gateway.connect(delegated.secret!), {
        code: 'unauthorized',
      })
    }
  )
  test(
    dialect + ' — a narrowed host session cannot mint access it does not hold',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account: admin } = await configure(gateway)
      const bound = gateway.forSession({
        ...admin.session,
        scopes: ['gateway:keys:issue'],
      })
      await assert.rejects(bound.createKey(keyCommand('delegate')), {
        code: 'forbidden',
      })
    }
  )
}
