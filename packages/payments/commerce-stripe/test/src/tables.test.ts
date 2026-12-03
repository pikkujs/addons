import assert from 'node:assert/strict'
import test from 'node:test'
import { createTestDb } from './harness.js'

const customer = (id: string, stripeAccount: string | null) => ({
  id,
  ownerType: 'user',
  ownerId: 'u1',
  stripeCustomerId: `cus_${id}`,
  email: null,
  stripeAccount,
  createdAt: '2026-01-01T00:00:00.000Z',
})

test('an owner has one customer on the default account', async () => {
  const db = createTestDb()
  await db.insertInto('paymentCustomer').values(customer('a', null)).execute()
  await assert.rejects(
    db.insertInto('paymentCustomer').values(customer('b', null)).execute(),
    /UNIQUE/
  )
})

test('an owner has one customer per named account, besides the default one', async () => {
  const db = createTestDb()
  await db.insertInto('paymentCustomer').values(customer('a', null)).execute()
  await db.insertInto('paymentCustomer').values(customer('b', 'acct_eu')).execute()
  await db.insertInto('paymentCustomer').values(customer('c', 'acct_us')).execute()
  await assert.rejects(
    db.insertInto('paymentCustomer').values(customer('d', 'acct_eu')).execute(),
    /UNIQUE/
  )
})

test('flags and counters default the way the SQL did', async () => {
  const db = createTestDb()
  await db
    .insertInto('paymentProduct')
    .values({ id: 'p', slug: 'tee', name: 'Tee', createdAt: 'x', updatedAt: 'x' } as any)
    .execute()
  const product = await db.selectFrom('paymentProduct').selectAll().executeTakeFirstOrThrow()
  assert.equal(product.requiresShipping, 1)
  assert.equal(product.active, 1)
  await db
    .insertInto('paymentOrder')
    .values({ id: 'o', amountMinor: 100, currency: 'eur', status: 'pending', createdAt: 'x', updatedAt: 'x' } as any)
    .execute()
  const order = await db.selectFrom('paymentOrder').selectAll().executeTakeFirstOrThrow()
  assert.equal(order.amountRefundedMinor, 0)
  assert.equal(order.captureMethod, 'automatic')
  assert.equal(order.fulfillmentStatus, 'not_required')
})
