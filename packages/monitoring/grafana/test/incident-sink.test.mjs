import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createGrafanaIncidentSink } from '../dist/src/incident-sink.js'
import { GrafanaService } from '../dist/src/grafana-api.service.js'
test('Grafana emits a redacted time annotation and requires an ID', async (t) => {
  const calls = capture(t, [200, { id: 47 }], [200, {}])
  const client = new GrafanaService({
    apiKey: 'local',
    baseUrl: variables.get(),
  })
  const sink = createGrafanaIncidentSink({ id: 'annotation', client })
  assert.deepEqual(await sink.write(event, deliveryId), { reference: '47' })
  assert.equal(calls[0].url.pathname, '/api/annotations')
  assert.equal(calls[0].body.time, event.at)
  assert.equal(sink.idempotent, false)
  await assert.rejects(sink.write(event, deliveryId), /receipt/)
})
