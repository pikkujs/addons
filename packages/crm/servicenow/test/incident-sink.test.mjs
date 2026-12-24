import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createServiceNowIncidentSink } from '../dist/src/incident-sink.js'
import { ServicenowService } from '../dist/src/servicenow-api.service.js'
test('ServiceNow reuses a correlated sys_id and refuses ambiguous matches', async (t) => {
  const row = { sys_id: 'ab'.repeat(16) }
  const found = [200, { result: [row] }]
  const calls = capture(
    t,
    [200, { result: [] }],
    [201, { result: row }],
    found,
    found,
    [200, { result: row }],
    [200, { result: [row, row] }]
  )
  const client = new ServicenowService({ apiKey: 'local' }, variables)
  const sink = createServiceNowIncidentSink({
    id: 'snow',
    client,
    title: 'Incident',
    acknowledgedState: '2',
    resolvedState: '6',
    closeCode: 'Solved',
  })
  for (const action of ['declared', 'declared', 'resolved']) {
    assert.equal(
      (await sink.write({ ...event, event: 'incident.' + action }, deliveryId))
        .reference,
      row.sys_id
    )
  }
  assert.equal(calls.filter((c) => c.method === 'POST').length, 1)
  assert.equal(
    calls[0].url.searchParams.get('sysparm_query'),
    'correlation_id=pikku:case-1'
  )
  assert.equal(calls[1].body.correlation_id, 'pikku:case-1')
  assert.equal(calls[4].url.pathname, '/now/table/incident/' + row.sys_id)
  assert.equal(calls[4].body.state, '6')
  await assert.rejects(sink.write(event, deliveryId), /Ambiguous/)
  await assert.rejects(
    sink.write({ ...event, incidentId: 'bad^OR' }, deliveryId),
    /Unsupported/
  )
})

import { servicenowBaseUrlSchema } from '../dist/src/servicenow.variable.js'
test('the configured tenant endpoint must be HTTPS without credentials or a query', () => {
  const endpoint = 'https://shop.service-now.com/api'
  assert.equal(servicenowBaseUrlSchema.parse(endpoint), endpoint)
  for (const invalid of [
    endpoint.replace('https', 'http'),
    endpoint.replace('://', '://secret@'),
    endpoint + '?key=x',
  ]) {
    assert.equal(servicenowBaseUrlSchema.safeParse(invalid).success, false)
  }
})
