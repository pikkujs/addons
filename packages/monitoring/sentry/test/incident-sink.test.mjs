import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createSentryIssueSink } from '../dist/src/incident-sink.js'
import { SentryService } from '../dist/src/sentry-api.service.js'
test('Sentry never treats an event ID as an issue ID', async (t) => {
  const calls = capture(t, [200, { id: '256', status: 'resolved' }])
  const client = new SentryService({ token: 'local', baseUrl: variables.get() })
  let mapped
  const sink = createSentryIssueSink({
    id: 'sentry',
    client,
    organization: 'shop',
    resolveGroup: async () => mapped,
    capture: async (payload) => {
      assert.deepEqual(payload.fingerprint, ['pikku', event.issueId])
      assert.equal(payload.event_id, deliveryId.replaceAll('-', ''))
      assert(!JSON.stringify(payload).includes('private'))
      return payload.event_id
    },
  })
  const open = { ...event, event: 'issue.opened' }
  const closed = { ...event, event: 'issue.resolved' }
  assert.match((await sink.write(open, deliveryId)).reference, /^event:/)
  await assert.rejects(sink.write(closed, deliveryId), /mapping/)
  mapped = '../other'
  await assert.rejects(sink.write(closed, deliveryId), /mapping/)
  mapped = '256'
  assert.deepEqual(await sink.write(closed, deliveryId), {
    reference: 'issue:256',
  })
  assert.equal(calls[0].url.pathname, '/api/0/organizations/shop/issues/256/')
  assert.deepEqual(calls[0].body, { status: 'resolved' })
})
