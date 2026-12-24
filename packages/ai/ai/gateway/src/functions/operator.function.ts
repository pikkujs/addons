import { pikkuSessionlessFunc } from '#pikku/function'
import { identifier } from '@pikku/addon-ai'
import { z } from 'zod'
import { owner, provision } from '../admin.js'
import { serve } from '../server.js'

export const Directory = z.object({ directory: z.string().min(1) })
export const Tenant = Directory.extend({ tenant: identifier })
export const Operation = Tenant.extend({
  operation: z.string().regex(/^[a-zA-Z]+$/),
})

export const checkStore = pikkuSessionlessFunc({
  auth: false,
  input: Directory,
  func: async ({ config }) => {
    const { installationId, writerId } = config.gateway
    return { installationId, writerId }
  },
})
export const startGateway = pikkuSessionlessFunc({
  auth: false,
  input: Directory,
  func: async ({ config }) => serve(config.gateway),
})
export const bootstrapTenant = pikkuSessionlessFunc({
  auth: false,
  input: Tenant,
  func: async ({ config, aiGateway }, { tenant }) =>
    provision(aiGateway, config.directory, tenant),
})
export const checkpointWriter = pikkuSessionlessFunc({
  auth: false,
  input: Tenant,
  func: async ({ config, aiGateway }, { tenant }) => {
    const { secret } = await owner(aiGateway, config.directory, tenant)
    return aiGateway.writerCheckpoint(secret)
  },
})
export const transferWriter = pikkuSessionlessFunc({
  auth: false,
  input: Tenant,
  func: async ({ config, aiGateway }, { tenant }) => {
    const { secret } = await owner(aiGateway, config.directory, tenant)
    return aiGateway.transferWriter(secret, await Bun.stdin.json())
  },
})
export const maintainTenant = pikkuSessionlessFunc({
  auth: false,
  input: Tenant,
  func: async ({ config, aiGateway }, { tenant }) => {
    const { account } = await owner(aiGateway, config.directory, tenant)
    const swept = await account.sweepExpired({})
    const deliveries = config.gateway.webhooks.length
      ? await account.drainPublications({ limit: 10 })
      : undefined
    return { swept, deliveries, health: await account.accountingHealth() }
  },
})
export const operatorRPC = pikkuSessionlessFunc({
  auth: false,
  input: Operation,
  func: async ({ invokeAsOwner }, { tenant, operation }) =>
    invokeAsOwner(tenant, operation, await Bun.stdin.json()),
})
