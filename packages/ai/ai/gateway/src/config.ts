import { mkdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pikkuConfig } from '#pikku/setup'
import { ForbiddenError } from '#pikku/error'

import { z } from 'zod'
import { identifier, ModelRouteSchema } from '@pikku/addon-ai'
import { ServiceUnavailableError } from '#pikku/error'
import type { Resolve } from './inference.js'

const secret = z.string().regex(/^[A-Z][A-Z_0-9]{0,127}$/)
const url = z.url().refine((value) => {
  const u = new URL(value)
  return (
    !u.username &&
    !u.password &&
    !u.search &&
    !u.hash &&
    (u.protocol === 'https:' ||
      (u.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(u.hostname)))
  )
})
const binding = z
  .strictObject({
    adapter: z.enum(['forward', 'vercel-chat']).default('forward'),
    tenantId: identifier,
    route: ModelRouteSchema,
    baseURL: url,
    apiKeyEnv: secret.optional(),
    // Only set for a backend that enforces a hard prompt bound before billing.
    inputLimit: z.number().int().positive().optional(),
  })
  .refine(
    (v) =>
      v.route.mode !== 'subscription' &&
      v.route.cache !== 'ttl' &&
      (!v.inputLimit || v.inputLimit <= v.route.maxInputTokens) &&
      (v.adapter !== 'vercel-chat' ||
        v.route.capabilities.join(',') === 'responses') &&
      (v.route.mode === 'local'
        ? ['127.0.0.1', '[::1]'].includes(new URL(v.baseURL).hostname)
        : !!v.apiKeyEnv && v.baseURL.startsWith('https://'))
  )
const hook = z.strictObject({
  tenantId: identifier,
  reference: identifier,
  id: identifier,
  url: url.refine((s) => s.startsWith('https://')),
  secretEnv: secret,
})
export const Config = z
  .strictObject({
    installationId: identifier,
    writerId: identifier,
    postgresEnv: secret.optional(),
    bindings: z.array(binding).default([]),
    webhooks: z.array(hook).default([]),
    listen: z.enum(['127.0.0.1', '0.0.0.0']).default('127.0.0.1'),
    port: z.number().int().min(1).max(65535).default(8787),
    adminPort: z.number().int().min(1).max(65535).optional(),
  })
  .refine(
    (c) =>
      c.port !== c.adminPort &&
      new Set(c.bindings.map((b) => JSON.stringify([b.tenantId, b.route.id])))
        .size === c.bindings.length &&
      new Set(c.webhooks.map((b) => JSON.stringify([b.tenantId, b.reference])))
        .size === c.webhooks.length
  )
export type Config = z.output<typeof Config>
export function required(name: string) {
  const value = process.env[name]
  if (!value) throw new ServiceUnavailableError()
  return value
}
export function bindings(config: Config): Resolve {
  return (tenant, route) => {
    const b = config.bindings.find(
      (item) => item.tenantId === tenant && item.route.id === route.id
    )
    if (
      !b ||
      (b.apiKeyEnv && !process.env[b.apiKeyEnv]) ||
      JSON.stringify(ModelRouteSchema.parse(route)) !== JSON.stringify(b.route)
    )
      return
    return {
      adapter: b.adapter,
      baseURL: b.baseURL.replace(/\/+$/, ''),
      apiKey: b.apiKeyEnv ? required(b.apiKeyEnv) : undefined,
      inputLimit: b.inputLimit,
    }
  }
}

export const createConfig = pikkuConfig(
  async (_variables, args: { directory: string }, path: string[]) => {
    const directory = resolve(args.directory)
    await mkdir(directory, { mode: 0o700, recursive: true })
    if ((await stat(directory)).mode & 0o077) throw new ForbiddenError()
    const gateway = Config.parse(
      await Bun.file(join(directory, 'gateway.json')).json()
    )
    return {
      directory,
      gateway,
      initialize: path[0] === 'init',
      webhook: {
        allowedHosts: gateway.webhooks.map((h) => new URL(h.url).host),
      },
    }
  }
)
