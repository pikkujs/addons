import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createElasticsearchIncidentSink } from '../dist/src/incident-sink.js'
import { ElasticsearchService } from '../dist/src/elasticsearch-api.service.js'
test('Elasticsearch replaces a single document per delivery and validates the index', async (t) => {
  const calls = capture(
    t,
    [201, { _id: deliveryId, result: 'created' }],
    [200, { _id: deliveryId, result: 'updated' }]
  )
  const client = new ElasticsearchService(
    { apiKey: 'local', scheme: 'ApiKey' },
    variables
  )
  const sink = createElasticsearchIncidentSink({
    id: 'elastic',
    client,
    index: 'events',
  })
  await sink.write(event, deliveryId)
  await sink.write(event, deliveryId)
  assert.deepEqual(calls[0].body, calls[1].body)
  assert(
    calls.every(
      (c) =>
        c.url.pathname === '/events/_doc/' + deliveryId && c.method === 'PUT'
    )
  )
  assert.equal(calls[0].headers.Authorization, 'ApiKey local')
  assert.equal(calls[0].body.transition, 'incident.declared')
  assert.throws(() =>
    createElasticsearchIncidentSink({ id: 'elastic', client, index: '../all' })
  )
  await assert.rejects(sink.write(event, 'invalid/id'))
})

import { elasticsearchBaseUrlSchema } from '../dist/src/elasticsearch.variable.js'
test('the configured tenant endpoint must be HTTPS without credentials or a query', () => {
  const endpoint = 'https://events.example.org:9200'
  assert.equal(elasticsearchBaseUrlSchema.parse(endpoint), endpoint)
  for (const invalid of [
    endpoint.replace('https', 'http'),
    endpoint.replace('://', '://secret@'),
    endpoint + '?key=x',
  ]) {
    assert.equal(elasticsearchBaseUrlSchema.safeParse(invalid).success, false)
  }
})
