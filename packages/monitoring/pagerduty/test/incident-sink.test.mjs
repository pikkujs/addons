import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
} from '../../../../scripts/incident-fixtures.mjs'
import { createPagerDutyIncidentSink } from '../dist/src/incident-sink.js'
test('PagerDuty correlates the incident through escalation, acknowledgement and resolution', async (t) => {
  const response = [202, { status: 'success', dedup_key: 'pikku:case-1' }]
  const calls = capture(
    t,
    response,
    response,
    response,
    response,
    [429, { error: 'private-response' }],
    [202, {}]
  )
  const sink = createPagerDutyIncidentSink({
    id: 'pd',
    routingKey: 'routing',
    source: 'shop',
    region: 'eu',
  })
  assert.equal(sink.idempotent, false)
  for (const action of ['declared', 'escalated', 'acknowledged', 'resolved']) {
    const receipt = await sink.write(
      { ...event, event: 'incident.' + action },
      deliveryId
    )
    assert.equal(receipt.reference, 'pikku:case-1')
  }
  assert.deepEqual(
    calls.map((c) => c.body.event_action),
    ['trigger', 'trigger', 'acknowledge', 'resolve']
  )
  assert(
    calls.every(
      (c) =>
        c.url.href === 'https://events.eu.pagerduty.com/v2/enqueue' &&
        c.body.routing_key === 'routing' &&
        c.body.dedup_key === 'pikku:case-1'
    )
  )
  assert.equal(calls[0].body.payload.severity, 'error')
  assert.equal(calls[0].body.payload.custom_details.deliveryId, deliveryId)
  assert.equal(calls[2].body.payload, undefined)
  await assert.rejects(sink.write(event, deliveryId), /429/)
  await assert.rejects(sink.write(event, deliveryId), /receipt/)
  await assert.rejects(
    sink.write({ ...event, event: 'issue.opened' }, deliveryId),
    /Unsupported/
  )
})
