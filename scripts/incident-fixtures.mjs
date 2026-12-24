import assert from 'node:assert/strict'
export const variables = { get: () => 'https://provider.invalid' }
export const event = {
  event: 'incident.declared',
  incidentId: 'case-1',
  issueId: 'issue-1',
  severity: 'high',
  version: 2,
  at: 1_700_000_000_000,
  principalId: 'private-principal',
  reason: 'private-reason',
  subject: 'private-subject',
  type: 'runtime.degraded',
}
export const deliveryId = '9ab71210-dc26-42b8-8ba2-266e07edeb0a'
export function capture(t, ...responses) {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    assert.ok(responses.length, 'Unexpected provider request')
    assert(
      !JSON.stringify(request).includes('private-'),
      'Private event data leaked'
    )
    const [status, data] = responses.shift()
    requests.push({
      url: new URL(url),
      ...request,
      body: request.body ? JSON.parse(request.body) : undefined,
    })
    return Response.json(data, { status })
  })
  return requests
}
