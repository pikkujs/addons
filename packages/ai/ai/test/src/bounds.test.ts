import { test } from 'node:test'
import assert from 'node:assert/strict'
import { languageModelMeter } from '@pikku/addon-ai'
import {
  configure,
  database,
  request,
  route,
  targets,
  terminal,
} from './fixture.js'

const rule = {
  id: 'strict',
  period: '1d',
  enforcement: 'reserved',
  limitMicros: 800,
  maxConcurrent: 4,
} as const
const model = { model: request.model }
for (const dialect of targets) {
  test(
    dialect + ' — a public session snapshot cannot change the local authority',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      await account.createBudget({ idempotencyKey: 'strict', rule })
      const a = await account.admit(request, {})
      await account.beforeDispatch(a, 100)
      await account.commit(a, terminal)
      const event = JSON.parse(
        (
          await db
            .selectFrom('aiEvent')
            .select('payload')
            .executeTakeFirstOrThrow()
        ).payload
      )
      const { tenantId, subjectId, keyId, leaseId, keyRevision } = event
      const clone = { tenantId, subjectId, keyId, leaseId, keyRevision }
      assert.throws(() => gateway.forSession({ ...other.session, ai: clone }), {
        code: 'unauthorized',
      })
      assert.equal(Reflect.set(other.session, 'ai', clone), false)
      assert.equal(Reflect.set(other.session.ai, 'tenantId', tenantId), false)
      assert.equal(
        Reflect.set(other.session.scopes, 0, 'gateway:keys:manage'),
        false
      )
      assert.deepEqual((await other.getBudgetStatus(model)).limits, [])
    }
  )
  test(
    dialect + ' — a suspended budget fences work admitted before the overrun',
    async (t) => {
      const { gateway } = await database(t, dialect)
      const { account } = await configure(gateway)
      await account.createBudget({ idempotencyKey: 'strict', rule })
      const a = await account.admit(request, {})
      const b = await account.admit(request, {})
      await account.beforeDispatch(a, 100)
      const evidence = {
        ...terminal,
        usage: { ...terminal.usage!, outputTokens: 75 },
      }
      const result = await account.commit(a, evidence)
      assert.equal(result.providerCostMicros, 495)
      await assert.rejects(account.beforeDispatch(b, 100), {
        code: 'attempt_fenced',
      })
      await assert.rejects(account.admit(request, {}), {
        code: 'policy_suspended',
      })
      const edit = {
        id: rule.id,
        rule: { ...rule, maxConcurrent: 3 },
        idempotencyKey: 'queued-edit',
        expectedRevision: 1,
      }
      await assert.rejects(account.updateBudget(edit), {
        code: 'version_conflict',
      })
      assert.equal((await account.getBudget({ id: rule.id })).revision, 2)
      await account.updateBudget({
        ...edit,
        expectedRevision: 2,
        idempotencyKey: 'after-suspension',
      })
      assert.equal(
        (await account.getBudget({ id: rule.id })).state,
        'suspended'
      )
      await assert.rejects(account.admit(request, {}), {
        code: 'policy_suspended',
      })
      await account.commit(b, { outcome: 'failed', dispatched: false })
      assert.equal(
        (await account.getBudgetStatus(model)).limits[0]?.heldMicros,
        0
      )
    }
  )
  test(
    dialect +
      ' — reserved calls require a verified bound on the final model input',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account } = await configure(gateway)
      await account.createBudget({ idempotencyKey: 'strict', rule })
      const noCheck = await languageModelMeter(account).authorize(request)
      await assert.rejects(noCheck.beforeDispatch(), {
        code: 'invalid_request',
      })
      await noCheck.settle({ outcome: 'failed', dispatched: false })
      const metered = languageModelMeter(
        account,
        () => ({ inputTokenBound: 40 }),
        () => 41
      )
      const large = await metered.authorize(request)
      assert.equal(large.timeoutMs, route.timeoutMs)
      assert.ok(large.measureInput)
      const bound = await large.measureInput({ prompt: [] })
      await assert.rejects(large.beforeDispatch(bound), {
        code: 'invalid_request',
      })
      await large.settle({ outcome: 'failed', dispatched: false })
      const ok = await account.admit(request, {})
      await account.beforeDispatch(ok, 100)
      await account.commit(ok, terminal)
      assert.equal(
        (
          await db
            .selectFrom('aiAttempt')
            .selectAll()
            .where('state', '=', 'settled')
            .execute()
        ).length,
        1
      )
      assert.equal(
        (await account.getBudgetStatus(model)).limits[0]?.heldMicros,
        0
      )
    }
  )
}
