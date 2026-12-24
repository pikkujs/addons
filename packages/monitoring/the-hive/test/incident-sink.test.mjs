import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createTheHiveIncidentSink } from '../dist/src/incident-sink.js'
import { TheHiveService } from '../dist/src/the-hive-api.service.js'
test('TheHive sends a correlated alert only for a declaration', async (t) => {
  const calls = capture(t, [201, { _id: 'alert-1' }])
  const client = new TheHiveService({ token: 'local' }, variables)
  const sink = createTheHiveIncidentSink({
    id: 'thehive',
    client,
    source: 'warehouse',
  })
  assert.equal((await sink.write(event, deliveryId)).reference, 'alert-1')
  assert.equal(calls[0].url.pathname, '/v1/alert')
  assert.equal(calls[0].body.sourceRef, event.incidentId)
  await assert.rejects(
    sink.write({ ...event, event: 'incident.resolved' }, deliveryId),
    /only accepts/
  )
  assert.equal(calls.length, 1)
})

import { theHiveBaseUrlSchema } from '../dist/src/the-hive.variable.js'
test('the configured tenant endpoint must be HTTPS without credentials or a query', () => {
  const endpoint = 'https://alerts.example.org/api'
  assert.equal(theHiveBaseUrlSchema.parse(endpoint), endpoint)
  for (const invalid of [
    endpoint.replace('https', 'http'),
    endpoint.replace('://', '://secret@'),
    endpoint + '?key=x',
  ]) {
    assert.equal(theHiveBaseUrlSchema.safeParse(invalid).success, false)
  }
})
