import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createPagerDutyIncidentSink } from '@pikku/addon-pagerduty/incidents'
import { createSignl4IncidentSink } from '@pikku/addon-signl4/incidents'

const core = process.argv[2]
  ? resolve(process.argv[2], 'packages/core/dist/incidents/index.js')
  : fileURLToPath(import.meta.resolve('@pikku/core/incidents'))
const { IncidentManager, IncidentSinks, MemoryIncidentStore } = await import(
  pathToFileURL(core).href
)
const directory = mkdtempSync(join(tmpdir(), 'pikku-addon-incidents-'))
const factories = {
  pagerduty: 'createPagerDutyIncidentSink',
  signl4: 'createSignl4IncidentSink',
  servicenow: 'createServiceNowIncidentSink',
  elasticsearch: 'createElasticsearchIncidentSink',
  grafana: 'createGrafanaIncidentSink',
  'the-hive': 'createTheHiveIncidentSink',
  jira: 'createJiraIssueSink',
  linear: 'createLinearIssueSink',
  sentry: 'createSentryIssueSink',
}
const assertions = [
  'import type { IncidentSink } from ' + JSON.stringify(core),
  'type Sink<T extends IncidentSink> = T',
]
for (const [provider, name] of Object.entries(factories)) {
  const path = new URL(
    import.meta.resolve('@pikku/addon-' + provider + '/incidents')
  )
  assert.equal(typeof (await import(path.href))[name], 'function')
  assertions.push(
    'type Check' +
      name +
      ' = Sink<ReturnType<typeof import(' +
      JSON.stringify(fileURLToPath(path)) +
      ').' +
      name +
      '>>'
  )
}
writeFileSync(join(directory, 'contracts.mts'), assertions.join('\n'))
const config = join(directory, 'tsconfig.json')
writeFileSync(
  config,
  JSON.stringify({
    compilerOptions: {
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      module: 'NodeNext',
      target: 'ES2022',
    },
    files: ['contracts.mts'],
  })
)
execFileSync(resolve('node_modules/.bin/tsc'), ['-p', config], {
  stdio: 'inherit',
})
const store = new MemoryIncidentStore()
const sinks = new IncidentSinks()
const map = { 'runtime.degraded': ['incident.declared', 'incident.resolved'] }
let now = 1000
const calls = []
sinks.add(
  createPagerDutyIncidentSink({
    id: 'pd',
    routingKey: 'example',
    source: 'test',
    fetch: async (_, init) => {
      const body = JSON.parse(init.body)
      calls.push(body)
      return calls.length === 1
        ? Response.json({}, { status: 503 })
        : Response.json(
            { status: 'success', dedup_key: body.dedup_key },
            { status: 202 }
          )
    },
  }),
  map
)
let signl4Calls = 0
sinks.add(
  createSignl4IncidentSink({
    id: 'signl',
    title: 'Test',
    teamSecret: 'test',
    fetch: async () => {
      signl4Calls++
      throw Error('missing receipt')
    },
  }),
  { 'runtime.degraded': ['incident.declared'] }
)
const boot = () =>
  new IncidentManager(store, {
    sinks,
    scope: { organizationId: 'o', projectId: 'p', stageId: 's' },
    subject: 'checkout',
    policyVersion: 'v1',
    now: () => now,
    policies: {
      urgent: {
        name: 'Rapid failures',
        description: 'Page on a burst',
        rules: [
          {
            id: 'burst',
            when: { errors: 2, within: '30s' },
            action: 'incident',
            severity: 'high',
          },
        ],
      },
    },
  })
const manager = boot()
await manager.reportBatch(
  ['a', 'b'].map((id) => ({
    eventId: id,
    operationId: id,
    outcome: 'fault',
    at: now,
  }))
)
await manager.flush()
now += 5000
const restarted = boot()
await restarted.flush()
assert.equal(signl4Calls, 1)
assert.equal(calls.length, 1)
const pending = (await restarted.deliveries()).find((d) => d.destination === 'pd')
assert.equal(pending.status, 'failed')
assert.equal(pending.ambiguous, true)
await assert.rejects(restarted.retry(pending.id), /Confirm the provider outcome/)
await restarted.retry(pending.id, {
  principalId: 'ops',
  reason: 'Confirmed no trigger reached the provider',
})
await restarted.flush()
assert.equal(calls.length, 2)
assert.deepEqual(calls[0], calls[1])
const [incident] = await restarted.inbox()
await restarted.incidents.resolve(incident.id, {
  principalId: 'ops',
  commandId: 'close',
  expectedVersion: incident.version,
  reason: 'checked',
})
await restarted.flush()
assert.equal(calls[2].event_action, 'resolve')
assert.equal(calls[2].dedup_key, calls[0].dedup_key)
assert.equal((await restarted.deliveries())[0].status, 'failed')
assert.equal(
  (await restarted.deliveryHistory()).filter((r) => r.status === 'delivered')
    .length,
  2
)
console.log(
  'Nine public factories satisfy IncidentSink. Restart, reviewed replay, ambiguous receipt and resolution passed.'
)
