import { KyselyWebhookService, type KyselyPikkuDB } from '@pikku/kysely'
import {
  pikkuWebhookWorkerFunc,
  PIKKU_OUTGOING_WEBHOOK_QUEUE_NAME,
  type WebhookJobData,
} from '@pikku/core/services'
import { getSingletonServices } from '@pikku/core/state'
import type { Kysely } from 'kysely'
import type { GatewayTables, UsageWebhooks } from '@pikku/addon-ai/database'
import { required, type Config } from './config.js'

// The database publication remains leased until Pikku's worker succeeds.
// A crash or negative ACK leaves the publication available for another drain.
export async function deliveries(
  db: Kysely<GatewayTables>,
  hooks: Config['webhooks']
): Promise<UsageWebhooks> {
  const service = new KyselyWebhookService(
    {
      supportsResults: false,
      async getJob() {
        return null
      },
      async add(queue, data, options): Promise<string> {
        if (queue !== PIKKU_OUTGOING_WEBHOOK_QUEUE_NAME || !options?.jobId)
          throw new Error('Invalid webhook job')
        await pikkuWebhookWorkerFunc(
          { logger: getSingletonServices().logger, webhookService: service },
          data as WebhookJobData
        )
        return options.jobId
      },
    },
    db as unknown as Kysely<KyselyPikkuDB>
  )
  await service.init()
  return {
    service,
    async resolve(tenantId, reference) {
      const dest = hooks.find(
        (h) => h.tenantId === tenantId && h.reference === reference
      )
      if (dest)
        return { url: dest.url, id: dest.id, secret: required(dest.secretEnv) }
    },
  }
}
