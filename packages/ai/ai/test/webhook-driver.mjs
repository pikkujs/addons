import { createNodeSqliteKysely } from '@pikku/kysely-node-sqlite'
import {
  applyPikkuSchemas,
  webhookSchema,
  KyselyWebhookService,
} from '@pikku/kysely'
import { setSingletonServices } from '@pikku/core/state'
import { pikkuWebhookWorkerFunc } from '@pikku/core/services'
import { createServer } from 'node:http'
import { once } from 'node:events'
import assert from 'node:assert/strict'

/** Actual Pikku store, signer and worker. Capture the broker boundary for deterministic failures.
 * @param {import('node:test').TestContext} t */
export async function webhookHost(t) {
  /** @type {import('kysely').Kysely<import('@pikku/kysely').KyselyPikkuDB>} */
  const db = createNodeSqliteKysely({ filename: ':memory:' })
  t.after(() => db.destroy())
  await applyPikkuSchemas(db, [webhookSchema])
  /** @type {Array<{data:import('@pikku/core/services').WebhookJobData, options:any}>} */
  const jobs = []
  /** @type {Array<{body:string,signature:string}>} */
  const deliveries = []
  let url = 'https://hooks.example.test/usage'
  if (process.env.PIKKU_AI_TEST_WEBHOOK === '1') {
    const server = createServer(async (req, res) => {
      let body = ''
      for await (const chunk of req) body += chunk
      deliveries.push({
        body,
        signature: String(req.headers['x-pikku-signature']),
      })
      res.writeHead(deliveries.length === 1 ? 503 : 204)
      res.end()
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(
      () =>
        new Promise((resolve, reject) =>
          server.close((e) => (e ? reject(e) : resolve(undefined)))
        )
    )
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    url = 'http://127.0.0.1:' + address.port + '/usage'
  }
  const host = new URL(url).host
  const logger = { error() {}, warn() {}, info() {}, debug() {} }
  setSingletonServices(
    /** @type {any} */ ({
      logger,
      config: { webhook: { allowedHosts: [host], privateHosts: [host] } },
    })
  )
  let loseAck = false
  const queue = {
    /** @param {string} name @param {any} data @param {any} options */
    add: async (name, data, options) => {
      assert.equal(name, 'pikku-outgoing-webhooks')
      jobs.push({ data, options })
      if (loseAck) {
        loseAck = false
        throw new Error('Queue ack was lost')
      }
      return 'job-' + jobs.length
    },
  }
  const service = new KyselyWebhookService(/** @type {any} */ (queue), db)
  await service.init()
  return {
    service,
    jobs,
    url,
    deliveries,
    loseNextAck() {
      loseAck = true
    },
    /** @param {number} index */
    deliver: (index) =>
      pikkuWebhookWorkerFunc(
        { logger: /** @type {any} */ (logger), webhookService: service },
        jobs[index].data
      ),
  }
}
