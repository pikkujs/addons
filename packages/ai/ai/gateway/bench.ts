import { TableNode } from 'kysely'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { createOpenAI } from '@ai-sdk/openai'
import {
  fixtureCatalog,
  languageModelMeter,
  type ModelRoute,
} from '@pikku/addon-ai'
import { createGateway } from '@pikku/addon-ai/database'
import { openStore } from './src/store.js'
import { createApplication, inference as handle } from './test/application.js'
import { provider } from './test/provider.js'
import { EventSourceParserStream } from 'eventsource-parser/stream'

const model = 'fixture/sample'
const route: ModelRoute = {
  id: model,
  mode: 'metered',
  enabled: true,
  provider: 'fixture.chat',
  upstreamModel: 'sample',
  credentialRef: 'primary',
  payer: 'byok',
  capabilities: ['chat', 'responses', 'stream'],
  cache: 'read',
  maxInputTokens: 1000,
  maxOutputTokens: 64,
  timeoutMs: 10000,
}
const installation = { installationId: 'bench', writerId: 'local' }
const prompt = 'Return the city Paris'
const baseURL = 'https://fixture.invalid/v1'
const concurrency = Number(process.env.CONCURRENCY ?? 4)
const requests = Number(process.env.REQUESTS ?? 160)
const paths = [
  'embedded',
  'forward',
  'translate',
  'embedded-stream',
  'forward-stream',
]
const workers = Number(process.env.WORKERS ?? 1)
for (const v of [workers, requests, concurrency])
  assert(Number.isSafeInteger(v) && v > 0)
assert(
  concurrency <= 16 &&
    requests % concurrency === 0 &&
    concurrency % workers === 0
)
const runner = process.env.METERED_RUNNER
assert(
  runner,
  'Set METERED_RUNNER to the built DEV-813 ai-vercel dist/index.js'
)
const { VercelAgentRunner } = await import(resolve(runner))

async function worker(dir: string, path: string) {
  const { db } = await openStore({
    ...installation,
    filename: join(dir, 'bench.db'),
  })
  // SQLite serializes writers on the first update of the tenant row. This
  // interval also includes query compilation and driver execution.
  const guard: number[] = []
  const timings = new WeakMap<object, number>()
  const gateway = createGateway(
    db.withPlugin({
      transformQuery({ queryId, node }) {
        if (
          node.kind === 'UpdateQueryNode' &&
          node.table &&
          TableNode.is(node.table) &&
          node.table.table.identifier.name === 'ai_tenant'
        )
          timings.set(queryId, performance.now())
        return node
      },
      async transformResult({ queryId, result }) {
        const t = timings.get(queryId)
        if (t !== undefined) guard.push(performance.now() - t)
        return result
      },
    }),
    installation
  )
  try {
    const key = await Bun.file(join(dir, 'key')).text()
    const embedded = path.startsWith('embedded')
    const streaming = path.endsWith('-stream')
    const translated = path === 'translate'
    let hits = 0
    const dispatch = (req: Request) => {
      hits++
      return provider(req)
    }
    const client = createOpenAI({
      name: 'fixture',
      apiKey: 'fixture',
      baseURL,
      fetch: Object.assign(
        (url: RequestInfo | URL, init?: RequestInit) =>
          dispatch(new Request(url, init)),
        { preconnect: fetch.preconnect }
      ),
    })
    const agent = new VercelAgentRunner({
      fixture: (id: string) => client.chat(id),
    })
    await createApplication(
      gateway,
      () => ({
        baseURL,
        apiKey: 'fixture',
        adapter: translated ? 'vercel-chat' : 'forward',
      }),
      dispatch
    )
    const latencies: number[] = [],
      first: number[] = []
    async function call() {
      const start = performance.now()
      let token = 0
      if (embedded) {
        const account = await gateway.connect(key)
        const metered = agent.withMetering(languageModelMeter(account))
        const args = {
          model,
          instructions: '',
          messages: [
            { id: 'm', role: 'user', content: prompt, createdAt: new Date() },
          ],
          maxSteps: 1,
          tools: [],
          toolChoice: 'auto',
        }
        const result = streaming
          ? await metered.stream(args, {
              send: async (chunk: any) => {
                if (chunk.type === 'text-delta' || chunk.type === 'text')
                  token ||= performance.now()
              },
            })
          : await metered.run(args)
        assert.equal(result.text, 'hello')
      } else {
        const body = translated
          ? { model, input: prompt }
          : {
              model,
              stream: streaming,
              messages: [{ role: 'user', content: prompt }],
            }
        const r = await handle(
          new Request(
            'http://bench/v1/' +
              (translated ? 'responses' : 'chat/completions'),
            {
              method: 'POST',
              headers: {
                authorization: 'Bearer ' + key,
                'content-type': 'application/json',
              },
              body: JSON.stringify(body),
            }
          )
        )
        assert.equal(r.status, 200)
        if (streaming) {
          const events = r
            .body!.pipeThrough(new TextDecoderStream())
            .pipeThrough(new EventSourceParserStream())
          let done = false
          for await (const e of events) {
            if (e.data === '[DONE]') done = true
            else if (JSON.parse(e.data).choices?.[0]?.delta?.content)
              token ||= performance.now()
          }
          assert(done)
        } else assert((await r.text()).includes('hello'))
      }
      if (streaming) {
        assert(token > 0)
        first.push(token - start)
      }
      latencies.push(performance.now() - start)
    }
    const lanes = concurrency / workers
    await Promise.all(Array.from({ length: lanes }, call))
    guard.length = 0
    latencies.length = 0
    first.length = 0
    hits = 0
    await Bun.write(join(dir, 'ready-' + process.argv[5]), '')
    while (!(await Bun.file(join(dir, 'start')).exists())) await Bun.sleep(2)
    const cpu = process.cpuUsage(),
      start = Date.now()
    await Promise.all(
      Array.from({ length: lanes }, async () => {
        for (let n = 0; n < requests / concurrency; n++) await call()
      })
    )
    const end = Date.now(),
      used = process.cpuUsage(cpu)
    assert.equal(hits, requests / workers)
    console.log(
      JSON.stringify({
        guard,
        latencies,
        first,
        start,
        end,
        cpu: (used.user + used.system) / 1000,
        rss: process.memoryUsage.rss(),
      })
    )
  } finally {
    await db.destroy()
  }
}
function percentile(samples: number[], q: number) {
  if (!samples.length) return null
  return +samples
    .sort((a, b) => a - b)
    [Math.ceil(samples.length * q) - 1].toFixed(2)
}
async function group(path: string) {
  const dir = await mkdtemp(join(tmpdir(), 'pikku-bench-'))
  const { db, gateway } = await openStore({
    ...installation,
    filename: join(dir, 'bench.db'),
    initialize: true,
  })
  const children: ReturnType<typeof Bun.spawn>[] = []
  try {
    const owner = await gateway.bootstrap({
      tenantId: 'bench',
      subjectId: 'owner',
    })
    const account = await gateway.connect(owner.token)
    await account.importPrices({
      snapshot: fixtureCatalog,
      idempotencyKey: 'prices',
    })
    await account.activatePrices({
      version: fixtureCatalog.version,
      expectedVersion: null,
      idempotencyKey: 'active',
    })
    await account.putRoute({
      route,
      expectedRevision: 0,
      idempotencyKey: 'put',
    })
    const client = await account.createKey({
      subjects: ['client'],
      externalId: 'client',
      idempotencyKey: 'issue',
      maxConcurrent: 16,
      allowModels: [model],
      scopes: ['gateway:inference:invoke'],
    })
    await Bun.write(join(dir, 'key'), client.secret!)
    const results = Array.from({ length: workers }, (_, i) => {
      const child = Bun.spawn(
        [process.execPath, import.meta.path, 'worker', dir, path, String(i)],
        { stdout: 'pipe', stderr: 'inherit' }
      )
      children.push(child)
      return new Response(child.stdout).text()
    })
    const deadline = Date.now() + 30000
    for (let i = 0; i < workers; i++)
      while (!(await Bun.file(join(dir, 'ready-' + i)).exists())) {
        assert(
          Date.now() < deadline && children[i].exitCode === null,
          'Worker failed before warmup'
        )
        await Bun.sleep(5)
      }
    await Bun.write(join(dir, 'start'), '')
    const rows = (await Promise.all(results)).map((s) => JSON.parse(s))
    for (const c of children) assert.equal(await c.exited, 0)
    const elapsed =
      Math.max(...rows.map((r) => r.end)) -
      Math.min(...rows.map((r) => r.start))
    const summary = await account.getUsageSummary({
      from: Date.now() - 86400000,
      until: Date.now() + 1000,
    })
    assert.equal(summary.settled, requests + concurrency)
    assert.equal(summary.providerCostMicros, 170 * (requests + concurrency))
    const times = rows.flatMap((r) => r.latencies)
    console.log(
      JSON.stringify({
        path,
        requests,
        workers,
        concurrency,
        rps: Math.round((requests * 1000) / elapsed),
        p50ms: percentile(times, 0.5),
        p95ms: percentile(times, 0.95),
        firstTokenP50ms: percentile(
          rows.flatMap((r) => r.first),
          0.5
        ),
        tenantUpdateP95ms: percentile(
          rows.flatMap((r) => r.guard),
          0.95
        ),
        cpuMs: Math.round(rows.reduce((n, r) => n + r.cpu, 0)),
        rssMiB: Math.round(rows.reduce((n, r) => n + r.rss, 0) / 1048576),
        deltaMicros:
          summary.providerCostMicros - 170 * (requests + concurrency),
      })
    )
  } finally {
    for (const c of children) if (c.exitCode === null) c.kill()
    await Promise.all(children.map((c) => c.exited))
    await db.destroy()
    await rm(dir, { recursive: true, force: true })
  }
}
if (process.argv[2] === 'worker') await worker(process.argv[3], process.argv[4])
else for (const path of paths) await group(path)
