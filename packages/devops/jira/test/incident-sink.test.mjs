import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  capture,
  event,
  deliveryId,
  variables,
} from '../../../../scripts/incident-fixtures.mjs'
import { createJiraIssueSink } from '../dist/src/incident-sink.js'
import { JiraService } from '../dist/src/jira-api.service.js'
test('Jira uses the configured project and issue type, and retains the delivery label', async (t) => {
  const calls = capture(t, [201, { key: 'OPS-5' }], [201, {}])
  const client = new JiraService({ apiKey: 'local' }, variables)
  const sink = createJiraIssueSink({
    id: 'jira',
    client,
    projectId: '123',
    issueTypeId: '45',
  })
  assert.deepEqual(
    await sink.write({ ...event, event: 'fix.requested' }, deliveryId),
    { reference: 'OPS-5' }
  )
  assert.equal(calls[0].url.pathname, '/rest/api/3/issue')
  assert.equal(calls[0].body.fields.project.id, '123')
  assert.equal(calls[0].body.fields.issuetype.id, '45')
  assert.ok(calls[0].body.fields.labels.includes('delivery-' + deliveryId))
  await assert.rejects(
    sink.write({ ...event, event: 'issue.opened' }, deliveryId),
    /receipt/
  )
  await assert.rejects(sink.write(event, deliveryId), /Unsupported/)
})

import { jiraBaseUrlSchema } from '../dist/src/jira.variable.js'
test('the configured tenant endpoint must be HTTPS without credentials or a query', () => {
  const endpoint =
    'https://api.atlassian.com/ex/jira/0c636ef0-20d4-47e1-a999-fbae2dce937f'
  assert.equal(jiraBaseUrlSchema.parse(endpoint), endpoint)
  for (const invalid of [
    endpoint.replace('https', 'http'),
    endpoint.replace('://', '://secret@'),
    endpoint + '?key=x',
  ]) {
    assert.equal(jiraBaseUrlSchema.safeParse(invalid).success, false)
  }
})
