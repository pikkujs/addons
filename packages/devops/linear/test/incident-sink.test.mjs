import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createLinearIssueSink } from '../dist/src/incident-sink.js'
import { LinearService } from '../dist/src/linear-api.service.js'
test('Linear uses GraphQL variables, rejects partial errors and never retries unknown creation', async (t) => {
  const data = { issueCreate: { success: true, issue: { id: 'linear-1' } } }
  const calls = capture(
    t,
    [200, { data }],
    [200, { data, errors: [{ message: 'no' }] }]
  )
  const client = new LinearService({ apiKey: 'local' }, variables)
  const sink = createLinearIssueSink({ id: 'linear', client, teamId: 'team' })
  const opened = { ...event, event: 'issue.opened' }
  assert.equal((await sink.write(opened, deliveryId)).reference, 'linear-1')
  assert.equal(calls[0].url.pathname, '/graphql')
  assert.equal(calls[0].body.variables.input.teamId, 'team')
  assert.equal(sink.idempotent, false)
  await assert.rejects(sink.write(opened, deliveryId), /receipt/)
})
