import { test, type TestContext } from 'node:test'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { createGateway } from '@pikku/addon-ai/database'
import {
  database,
  configure,
  targets,
  installation,
  terminal,
  request,
  route,
  type SharedDatabase,
} from './fixture.js'
import { phases, type Message, type Reply } from './replica.js'

async function start(
  t: TestContext,
  info: SharedDatabase,
  receipts = new Set<string>()
) {
  const child = fork(new URL('./replica.ts', import.meta.url), [], {
    execArgv: ['--import', 'tsx'],
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  })
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    const stopped = once(child, 'exit')
    child.kill('SIGKILL')
    await stopped
  }
  t.after(stop)
  const send = (command: Message) =>
    new Promise<Reply>((resolve, reject) => {
      const onExit = () => reject(new Error('Replica exited early'))
      const timer = setTimeout(
        () => reject(new Error('Timed out at ' + command.op)),
        20000
      )
      const receive = (response: Reply & { provider?: string }) => {
        if (response.provider) {
          receipts.add(response.provider)
          if (response.phase !== 'accepted') {
            child.send({ ...terminal, providerRequestId: response.provider })
            return
          }
          response = { phase: 'accepted', id: response.provider }
        }
        clearTimeout(timer)
        child.off('message', receive)
        child.off('exit', onExit)
        resolve(response)
      }
      child.once('exit', onExit)
      child.on('message', receive)
      child.send(command)
    })
  assert.deepEqual(await send({ op: 'start', info }), {})
  return { send, stop }
}
for (const dialect of targets) {
  test(
    dialect +
      ' — a second process observes key issuance, revocation, blocking and rotation immediately',
    async (t) => {
      const { gateway, info } = await database(t, dialect, true)
      const { token } = await configure(gateway)
      const [a, b] = await Promise.all([start(t, info), start(t, info)])
      try {
        for (const action of ['rotate', 'block', 'revoke'] as const) {
          const key = await a.send({ op: 'issue', token, name: action })
          assert.ok(key.secret)
          assert.deepEqual(await b.send({ op: 'login', token: key.secret }), {})
          assert.ok((await b.send({ op: 'admit' })).id)
          assert.equal((await b.send({ op: 'finish' })).count, 1)
          const changed = await a.send({
            op: action,
            token,
            id: key.id!,
            revision: 1,
          })
          assert.equal(changed.error, undefined)
          assert.equal((await b.send({ op: 'admit' })).error, 'unauthorized')
          assert.equal(
            (await b.send({ op: 'login', token: key.secret })).error,
            'unauthorized'
          )
          if (action === 'rotate') {
            assert.ok(changed.secret)
            assert.deepEqual(
              await b.send({ op: 'login', token: changed.secret }),
              {}
            )
            assert.ok((await b.send({ op: 'admit' })).id)
            assert.equal((await b.send({ op: 'finish' })).count, 1)
          }
        }
      } finally {
        await Promise.all([a.stop(), b.stop()])
      }
    }
  )
  for (const mode of ['reserved', 'settled'] as const) {
    test(
      dialect +
        ' — ' +
        mode +
        ' admission shares one 1000-micro pool across keys and isolates tenants',
      async (t) => {
        const { gateway, info } = await database(t, dialect, true)
        const { token, account } = await configure(gateway, 'a', 'pool')
        const other = await configure(gateway, 'b', 'pool')
        const replicas = await Promise.all([
          start(t, info),
          start(t, info),
          start(t, info),
          start(t, info),
        ])
        try {
          const rule = {
            id: 'shared',
            subjectId: 'pool',
            enforcement: mode,
            limitMicros: 1000,
            period: '1d',
            maxConcurrent: 4,
          } as const
          for (const a of [account, other.account])
            await a.createBudget({ rule, idempotencyKey: 'pool' })
          for (const [index, replica] of replicas.entries()) {
            const key = await replicas[0]!.send({
              op: 'issue',
              token: index === 3 ? other.token : token,
              name: 'key-' + index,
            })
            assert.ok(key.secret)
            assert.deepEqual(
              await replica.send({ op: 'login', token: key.secret }),
              {}
            )
          }

          const counts = [0, 0]
          const expected = mode === 'reserved' ? 3 : 4
          for (let round = 0; round < 6; round++) {
            const replies = await Promise.all(
              replicas.map((r) => r.send({ op: 'admit' }))
            )
            for (const [index, reply] of replies.entries()) {
              if (reply.id) counts[index === 3 ? 1 : 0]++
              else
                assert.equal(
                  reply.error,
                  mode === 'reserved'
                    ? 'budget_exhausted'
                    : 'concurrency_exceeded'
                )
            }
          }
          assert.deepEqual(counts, [expected, expected])
          const status = async () =>
            (await account.getBudgetStatus({ model: request.model })).limits[0]!
          assert.equal(
            (await status()).heldMicros,
            mode === 'reserved' ? 900 : 0
          )
          const result = await Promise.all(
            replicas.map((r) => r.send({ op: 'finish' }))
          )
          assert.equal(
            result.reduce((n, r) => n + r.count!, 0),
            2 * expected
          )
          assert.equal((await status()).settledMicros, expected * 300)
          assert.equal((await status()).heldMicros, 0)
          assert.equal(
            (await account.listUsageEvents({})).items.length,
            expected
          )
          assert.equal(
            (await other.account.listUsageEvents({})).items.length,
            expected
          )
          assert.equal(
            (await replicas[0]!.send({ op: 'admit' })).error,
            'budget_exhausted'
          )
        } finally {
          await Promise.all(replicas.map((r) => r.stop()))
        }
      }
    )
  }
  test(
    dialect +
      ' — SIGKILL before and after each durable boundary never repeats accepted inference',
    async (t) => {
      const { gateway, db, info } = await database(t, dialect, true)
      const { token, account } = await configure(gateway)
      await account.createBudget({
        idempotencyKey: 'pool',
        rule: {
          id: 'shared',
          period: '1d',
          maxConcurrent: 10,
          enforcement: 'reserved',
          limitMicros: 5000,
        },
      })
      const receipts = new Set<string>()
      for (const phase of phases) {
        const child = await start(t, info, receipts)
        const response = await child.send({ op: 'crash', phase, token })
        await child.stop()
        assert.equal(response.phase, phase, JSON.stringify(response))
        assert.ok(response.id)
        await assert.rejects(
          account.admit(request, {
            idempotencyKey: phase,
            fingerprint: 'b'.repeat(64),
          }),
          { code: 'attempt_exists' }
        )
      }
      const now = Date.now() + route.timeoutMs + 60000
      const peer = await createGateway(db, {
        ...installation,
        now: () => now,
      }).connect(token)
      assert.deepEqual(await peer.sweepExpired({}), {
        released: 1,
        unresolved: 3,
      })
      assert.equal(receipts.size, 3)
      const balance = async () =>
        (await peer.getBudgetStatus({ model: request.model })).limits[0]!
      assert.equal((await balance()).heldMicros, 1080)
      assert.equal((await balance()).settledMicros, 180)
      assert.equal(
        (await peer.listUsageEvents({})).items.filter(
          (e) => e.type === 'usage.settled'
        ).length,
        1
      )
      for (const item of (await peer.listUnresolvedAttempts({})).items) {
        if (!receipts.has(item.id)) continue
        await peer.reconcileAttempt({
          id: item.id,
          expectedRevision: item.revision,
          idempotencyKey: item.id,
          action: 'settle',
          reason: 'Provider confirmation',
          evidenceRef: item.id,
          evidence: { ...terminal, providerRequestId: item.id },
        })
      }
      assert.equal((await balance()).heldMicros, 360)
      assert.equal((await balance()).settledMicros, 540)
      const settled = (await peer.listUsageEvents({})).items.filter(
        (e) => e.type === 'usage.settled'
      )
      assert.equal(settled.length, 3)
      assert.deepEqual(new Set(settled.map((e) => e.attemptId)), receipts)
    }
  )
}
