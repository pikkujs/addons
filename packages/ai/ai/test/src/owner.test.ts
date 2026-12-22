import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGateway } from '@pikku/addon-ai/database'
import { database, installation, targets } from './fixture.js'

for (const dialect of targets) {
  test(
    dialect +
      ' — a vault write survives process loss, concurrent startup and retries',
    async (t) => {
      const { db, gateway } = await database(t, dialect)
      const identity = { tenantId: 'studio', subjectId: 'user' }
      let saved: string | undefined
      await assert.rejects(
        gateway.ensureOwner(identity, async (candidate) => {
          saved = candidate
          throw new Error('simulated exit')
        }),
        /simulated exit/
      )
      assert.match(saved!, /^pkai_[a-f0-9]{64}$/)
      assert.equal(
        (await db.selectFrom('aiTenant').selectAll().execute()).length,
        0
      )
      const keep = async (candidate: string) => (saved ??= candidate)
      const owner = () =>
        createGateway(db, installation).ensureOwner(identity, keep)
      const accounts = await Promise.all(Array.from({ length: 6 }, owner))
      const id = accounts[0]!.session.ai.keyId
      assert.ok(accounts.every((account) => account.session.ai.keyId === id))
      const leases = await db.selectFrom('aiLease').selectAll().execute()
      assert.equal(leases.length, 1)
      assert.ok(!JSON.stringify(leases).includes(saved!))
      await assert.rejects(
        gateway.ensureOwner({ ...identity, subjectId: 'another' }, keep),
        { code: 'unauthorized' }
      )
      await assert.rejects(
        gateway.ensureOwner(identity, async (value) => value),
        { code: 'unauthorized' }
      )
      await assert.rejects(
        gateway.ensureOwner(
          { tenantId: 'other', subjectId: 'user' },
          async () => 'bad'
        ),
        { code: 'unauthorized' }
      )
      await assert.rejects(
        gateway.ensureOwner({ tenantId: 'other', subjectId: 'user' }, keep)
      )
      assert.equal(
        (await db.selectFrom('aiTenant').selectAll().execute()).length,
        1
      )
      assert.equal((await owner()).session.ai.keyId, id)
    }
  )
}

for (const dialect of targets) {
  test(
    dialect + ' keeps key issuance atomic with application ownership',
    async (t) => {
      const { db, gateway } = await database(t, dialect)
      const owner = await gateway.bootstrap({
        tenantId: 'tenant',
        subjectId: 'manager',
      })
      const provision = async (fail: boolean) =>
        db.transaction().execute(async (trx) => {
          assert.throws(
            () => createGateway(trx, installation),
            /invalid_request/
          )
          const manager = await gateway.manage(trx, owner.token)
          assert.equal('admit' in manager, false)
          assert.equal('drainPublications' in manager, false)
          const issued = await manager.createKey({
            subjects: ['person'],
            allowModels: null,
            externalId: 'client',
            idempotencyKey: 'client',
            scopes: ['gateway:models:read'],
          })
          assert.ok(issued.secret)
          assert.equal((await manager.identify(issued.secret)).keyId, issued.id)
          if (fail) throw new Error('ownership rolled back')
          return issued.secret
        })
      await assert.rejects(provision(true), /ownership rolled back/)
      assert.equal(
        (await db.selectFrom('aiKey').selectAll().execute()).length,
        1
      )
      const token = await provision(false)
      assert.equal((await gateway.authenticate(token)).userId, 'person')
      await assert.rejects(
        db.transaction().execute((trx) => gateway.manage(trx, token)),
        /forbidden/
      )
    }
  )
}
for (const dialect of targets) {
  test(
    dialect +
      ' distinguishes the original provisioning credential from a delegated admin',
    async (t) => {
      const { db, gateway } = await database(t, dialect)
      const identity = { tenantId: 'studio', subjectId: 'desktop' }
      const { token } = await gateway.bootstrap(identity)
      const root = await gateway.connect(token)
      const { secret } = await root.createKey({
        subjects: ['desktop'],
        allowModels: null,
        externalId: 'limited',
        authority: 'tenant',
        scopes: ['gateway:models:read'],
        idempotencyKey: 'limited',
      })
      assert.ok(secret)
      assert.ok(gateway.isAdministrator(await gateway.authenticate(secret)))
      await assert.rejects(
        gateway.ensureOwner(identity, async () => secret),
        /unauthorized/
      )
      await assert.rejects(
        db.transaction().execute((trx) => gateway.manage(trx, secret)),
        /forbidden/
      )
    }
  )
}

import { configure, request, terminal } from './fixture.js'
for (const dialect of targets) {
  test(
    dialect +
      ' — a host can retire only a fully drained tenant, in the same transaction',
    async (t) => {
      const { gateway, db } = await database(t, dialect)
      const { account, token } = await configure(gateway)
      const { account: other } = await configure(gateway, 'b')
      const retire = (through: number, abort = false) =>
        db.transaction().execute(async (trx) => {
          const manager = await gateway.manage(trx, token)
          await manager.retire({
            idempotencyKey: 'close',
            reason: 'closed by owner',
            through,
          })
          if (abort) throw new Error('simulated rollback')
        })
      const attempt = await account.admit(request, {})
      await assert.rejects(retire(0), { code: 'version_conflict' })
      await account.beforeDispatch(attempt, 100)
      await assert.rejects(retire(0), { code: 'version_conflict' })
      await account.commit(attempt, terminal)
      await assert.rejects(retire(0), { code: 'version_conflict' })
      await assert.rejects(retire(1, true), /simulated rollback/)
      assert.equal((await account.listUsageEvents({})).items.length, 1)
      await retire(1)
      await assert.rejects(gateway.connect(token), { code: 'unauthorized' })
      await assert.rejects(account.admit(request, {}), { code: 'unauthorized' })
      assert.equal((await other.listUsageEvents({})).items.length, 0)
      assert.equal(
        (
          await db
            .selectFrom('aiCommand')
            .selectAll()
            .where('operation', '=', 'retire')
            .execute()
        ).length,
        1
      )
    }
  )
}
