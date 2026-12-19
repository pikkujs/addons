import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { createApp } from './harness.js'

const OWNER_FUNCTIONS = [
  'addSubscriber',
  'deleteList',
  'deleteSubscriber',
  'deleteTag',
  'getBroadcast',
  'haltBroadcast',
  'liftBounceSuppression',
  'listBroadcasts',
  'listBroadcastTemplates',
  'listLists',
  'listSubscribers',
  'listTags',
  'previewBroadcast',
  'resumeBroadcast',
  'saveList',
  'saveTag',
  'sendBroadcast',
  'sendTestEmail',
  'unsubscribeSubscriber',
  'updateSubscriber',
]
const PUBLIC_FUNCTIONS = ['confirmSubscription', 'subscribe', 'unsubscribe']
const SERVER_ONLY = [
  'deliverSubscriptionConfirmation',
  'finishBroadcast',
  'purgeExpiredSignups',
  'recordDeliveryFailure',
  'recordSubscriptionSignup',
  'sendBroadcastBatch',
]
const WORKFLOWS = ['sendBroadcastWorkflow', 'subscriptionConfirmationWorkflow']

const meta: Record<string, { expose?: boolean; sessionless?: boolean; scopes?: string[] }> = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../.pikku/addon/function/pikku-functions-meta.gen.json', import.meta.url)),
    'utf8'
  )
)

test('the function list is exactly the owner, public and server-only ones', () => {
  assert.deepEqual(
    Object.keys(meta).sort(),
    [...OWNER_FUNCTIONS, ...PUBLIC_FUNCTIONS, ...SERVER_ONLY, ...WORKFLOWS].sort()
  )
  for (const name of OWNER_FUNCTIONS) {
    assert.deepEqual(meta[name]!.scopes, ['subscribers:manage'], name)
    assert.equal(meta[name]!.sessionless, false, name)
    assert.equal(meta[name]!.expose, true, name)
  }
  for (const name of PUBLIC_FUNCTIONS) assert.equal(meta[name]!.expose, true, name)
  for (const name of [...SERVER_ONLY, ...WORKFLOWS]) assert.notEqual(meta[name]!.expose, true, name)
})

test('every owner function refuses no session and a session without the scope', async () => {
  const app = await createApp()
  for (const name of OWNER_FUNCTIONS) {
    await assert.rejects(app.client().call(`subscribers:${name}`), { name: 'MissingSessionError' }, name)
    for (const scopes of [[], ['admin', 'pikku:console'], ['subscribers:read'], ['subscribers:manage:extra']]) {
      await assert.rejects(
        app.client({ userId: 'someone', scopes }).call(`subscribers:${name}`),
        { name: 'MissingScopeError' },
        `${name} with ${scopes}`
      )
    }
  }
  assert.equal(app.mail.sent.length, 0)
})

test('the scope, or a grant above it, reaches an owner function', async () => {
  const app = await createApp()
  for (const scopes of [['subscribers:manage'], ['subscribers'], ['subscribers:*']]) {
    const answer = await app.client({ userId: 'owner', scopes }).call('subscribers:listLists')
    assert.deepEqual(answer, { lists: [] })
  }
})

test('no client reaches a server-only function or starts a workflow, whatever its scopes', async () => {
  const app = await createApp()
  const client = app.client({ userId: 'root', scopes: ['*'] })
  for (const name of [...SERVER_ONLY, ...WORKFLOWS]) {
    await assert.rejects(client.call(`subscribers:${name}`), { name: 'RPCNotFoundError' }, name)
  }
  for (const name of WORKFLOWS.flatMap((workflow) => [workflow, `subscribers:${workflow}`])) {
    await assert.rejects(client.startWorkflow(name), { name: 'WorkflowNotFoundError' }, name)
  }
})
