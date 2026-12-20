import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
} from '../../../../scripts/incident-fixtures.mjs'
import { createSignl4IncidentSink } from '../dist/src/incident-sink.js'
test('SIGNL4 isolates team secret and never automatically repeats an unknown send', async (t) => {
  const calls = capture(t, [202, {}], [200, {}], [200, {}], [500, {}])
  const sink = createSignl4IncidentSink({
    id: 's',
    title: 'Checkout',
    teamSecret: 'team',
  })
  for (const action of ['declared', 'acknowledged', 'resolved'])
    await sink.write({ ...event, event: 'incident.' + action }, deliveryId)
  assert.equal(sink.idempotent, false)
  assert.deepEqual(
    calls.map((c) => c.body['X-S4-Status']),
    ['new', 'acknowledged', 'resolved']
  )
  assert(
    calls.every(
      (c) =>
        c.body['X-S4-ExternalID'] === 'pikku:case-1' &&
        c.url.href === 'https://connect.signl4.com/webhook/team'
    )
  )
  await assert.rejects(sink.write(event, deliveryId), /SIGNL4 delivery failed/)
  assert.throws(() =>
    createSignl4IncidentSink({ id: 's', title: 'X', teamSecret: '../bad' })
  )
})
