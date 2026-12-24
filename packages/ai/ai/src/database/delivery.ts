import {
  InvalidKeyError,
  RevisionConflictError,
  GatewayResourceNotFoundError,
  AccountingUnavailableError,
} from './errors.js'
import { z } from 'zod'
import type { SingletonServices } from '../../types/application-types.js'
import type { GatewayTables } from '../../db/tables.js'
import { identifier } from '../catalog.js'
import { UsageEnvelope } from '../outgoing.webhooks.js'
import { requireDeliveryAdmin } from './policies.js'
import { UsageEventSchema } from './usage-event.js'
import {
  PageSchema,
  page,
  positive,
  reason,
  revision,
  revisionCommand,
} from './contracts.js'
import {
  checked,
  command,
  digest,
  type AccountContext,
  type Context,
} from './store.js'

type WebhookService = NonNullable<SingletonServices['webhookService']>
type SigningKey = { id: string; secret: string }
type Destination = SigningKey & { url: string }
export type UsageWebhooks = {
  service: Pick<WebhookService, 'send' | 'getDelivery'>
  /** Supply only host-approved tenant destinations. Resolve secrets on each handoff. */
  resolve(tenantId: string, reference: string): Promise<Destination | undefined>
}

/** Verify the raw signed body before parsing. Acknowledge only after a durable event-ID receipt. */
export async function verifyUsageWebhook(
  service: Pick<WebhookService, 'verify'>,
  input: {
    rawBody: string
    signature: string
    keys: readonly SigningKey[]
    now?: number
    tenantId: string
    installationId: string
    subscriptionId: string
  }
) {
  const { rawBody, signature, keys } = input
  if (
    typeof rawBody !== 'string' ||
    rawBody.length > 262144 ||
    typeof signature !== 'string' ||
    signature.length > 128 ||
    !keys.length ||
    keys.length > 4
  )
    throw new InvalidKeyError()
  const verified = await Promise.all(
    keys.map(async (key) =>
      key.secret.length >= 32 &&
      (await service.verify(key.secret, signature, rawBody))
        ? key.id
        : null
    )
  )
  if (!verified.some(Boolean)) throw new InvalidKeyError()
  const { event, sentAt, subscriptionId, signingKeyId } = UsageEnvelope.parse(
    JSON.parse(rawBody)
  )
  const age = checked(input.now ?? Date.now()) - sentAt
  if (
    !verified.includes(signingKeyId) ||
    event.installationId !== input.installationId ||
    event.tenantId !== input.tenantId ||
    subscriptionId !== input.subscriptionId ||
    age > 86400000 ||
    age < -60000
  )
    throw new InvalidKeyError()
  return event
}

export const DeliveryCommandSchema = z.strictObject({
  ...revisionCommand,
  reason,
})
export const ReplayReceiptSchema = z.strictObject({
  id: identifier,
  revision: positive,
  previousDeliveryId: z.string().nullable(),
})
const PublicationState = z.enum([
  'pending',
  'leased',
  'queued',
  'quarantined',
  'cancelled',
])
export const DeliveryListSchema = PageSchema.extend({
  state: PublicationState.optional(),
})
export const DeliveryPageSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: identifier,
      subscriptionId: identifier,
      eventId: identifier,
      revision: positive,
      state: PublicationState,
      jobId: z.string().nullable(),
      deliveryId: z.string().nullable(),
      deliveryStatus: z.enum(['pending', 'failed', 'delivered']).nullable(),
      availableAt: revision,
      attempts: revision.nullable(),
      failures: revision,
    })
  ),
  next: identifier.nullable(),
})
const DrainSchema = PageSchema.pick({ limit: true })
type Publication = GatewayTables['aiPublication']
const scope = 'gateway:delivery:manage'
async function authorized(ctx: Context, row: Publication) {
  const subscription = await ctx.trx
    .selectFrom('aiSubscription as s')
    .innerJoin('aiEvent as e', 'e.tenantId', 's.tenantId')
    .select(['s.events', 'e.type'])
    .where('s.tenantId', '=', ctx.tenant.id)
    .where('s.id', '=', row.subscriptionId)
    .where('e.id', '=', row.eventId)
    .where('s.state', '=', 'active')
    .where('s.destinationRef', '=', row.destinationRef)
    .executeTakeFirst()
  if (!subscription) return false
  const since = JSON.parse(subscription.events)[subscription.type]
  return Number.isSafeInteger(since) && since <= row.subscriptionRevision
}

function approved(destination?: Destination): destination is Destination {
  if (
    !destination ||
    !identifier.safeParse(destination.id).success ||
    typeof destination.secret !== 'string' ||
    destination.secret.trim().length < 32
  )
    return false
  let url: URL
  try {
    url = new URL(destination.url)
  } catch {
    return false
  }
  if (url.username || url.password || url.hash || url.search) return false
  return (
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(url.hostname))
  )
}

async function claim(ctx: Context) {
  await requireDeliveryAdmin(ctx)
  const { tenant, trx, now } = ctx
  const tenantId = tenant.id
  const row = await trx
    .selectFrom('aiPublication')
    .selectAll()
    .where('tenantId', '=', tenantId)
    .where('state', 'in', ['pending', 'leased'])
    .where('availableAt', '<=', now)
    .orderBy('availableAt')
    .orderBy('id')
    .limit(1)
    .executeTakeFirst()
  if (!row) return
  const lease = await trx
    .updateTable('aiPublication')
    .set({
      state: 'leased',
      availableAt: checked(now + 60000),
      fence: row.fence + 1,
    })
    .where('tenantId', '=', tenantId)
    .where('id', '=', row.id)
    .where('fence', '=', row.fence)
    .returningAll()
    .executeTakeFirstOrThrow()
  return lease
}

type Handoff =
  | { state: 'queued'; jobId: string; deliveryId?: string }
  | { state: 'cancelled' | 'quarantined' | 'deferred' }
async function enqueue(
  context: AccountContext,
  row: Publication,
  host: UsageWebhooks
): Promise<Handoff> {
  const dest = await host.resolve(row.tenantId, row.destinationRef)
  const snapshot = await context.run(scope, async (ctx) => {
    await requireDeliveryAdmin(ctx)
    const { tenant, trx, now } = ctx
    const active = await trx
      .selectFrom('aiPublication')
      .select('id')
      .where('tenantId', '=', tenant.id)
      .where('id', '=', row.id)
      .where('state', '=', 'leased')
      .where('fence', '=', row.fence)
      .where('availableAt', '>', now)
      .executeTakeFirst()
    if (!active) return 'deferred' as const
    if (!(await authorized(ctx, row))) return 'cancelled' as const
    const saved = await trx
      .selectFrom('aiEvent')
      .select('payload')
      .where('tenantId', '=', tenant.id)
      .where('id', '=', row.eventId)
      .executeTakeFirstOrThrow()
    return {
      sentAt: now,
      event: UsageEventSchema.parse(JSON.parse(saved.payload)),
      installationId: tenant.installationId,
    }
  })
  if (typeof snapshot === 'string') return { state: snapshot }
  const { event, sentAt, installationId } = snapshot
  if (
    !approved(dest) ||
    event.tenantId !== row.tenantId ||
    event.id !== row.eventId ||
    event.installationId !== installationId
  )
    return { state: 'quarantined' }
  const data = UsageEnvelope.parse({
    sentAt,
    signingKeyId: dest.id,
    subscriptionId: row.subscriptionId,
    event,
  })
  const result = await host.service.send({
    event: event.type,
    url: dest.url,
    data,
    secret: dest.secret,
    organizationId: await digest([installationId, row.tenantId]),
  })
  return { state: 'queued', jobId: result.jobId, deliveryId: result.deliveryId }
}

/** Back off only when the handoff itself failed. All HTTP retry state belongs to Pikku. */
async function finish(ctx: Context, row: Publication, result: Handoff) {
  await requireDeliveryAdmin(ctx)
  const failures = row.failures + Number(result.state === 'deferred')
  const state =
    result.state !== 'deferred'
      ? result.state
      : failures >= 10
        ? 'quarantined'
        : 'pending'
  const delay =
    state === 'pending'
      ? Math.min(300000, 1000 * 2 ** failures) +
        Math.floor(Math.random() * 1000)
      : 0
  const changed = await ctx.trx
    .updateTable('aiPublication')
    .set({
      state,
      failures,
      availableAt: checked(ctx.now + delay),
      fence: row.fence + 1,
      deliveryId:
        result.state === 'queued' ? (result.deliveryId ?? null) : null,
      jobId: result.state === 'queued' ? result.jobId : null,
    })
    .where('tenantId', '=', ctx.tenant.id)
    .where('id', '=', row.id)
    .where('fence', '=', row.fence)
    .where('state', '=', 'leased')
    .returning('id')
    .executeTakeFirst()
  if (!changed) return 'superseded'
  return state === 'pending' ? 'deferred' : state
}
export function delivery(context: AccountContext, host?: UsageWebhooks) {
  return {
    async drainPublications(data: z.input<typeof DrainSchema>) {
      const { limit } = DrainSchema.parse(data)
      if (!host) throw new AccountingUnavailableError()
      const totals = {
        queued: 0,
        deferred: 0,
        cancelled: 0,
        quarantined: 0,
        superseded: 0,
      }
      for (let index = 0; index < limit; index++) {
        const row = await context.run(scope, claim)
        if (!row) break
        let result: Handoff
        try {
          result = await enqueue(context, row, host)
        } catch {
          result = { state: 'deferred' }
        }
        const state = await context.run(scope, (ctx) =>
          finish(ctx, row, result)
        )
        totals[state]++
      }
      return totals
    },
    disableWebhook(data: z.input<typeof DeliveryCommandSchema>) {
      const input = DeliveryCommandSchema.parse(data)
      return command(
        context,
        scope,
        'disableWebhook',
        input,
        async (ctx) => {
          await requireDeliveryAdmin(ctx)
          const revision = input.expectedRevision + 1
          const changed = await ctx.trx
            .updateTable('aiSubscription')
            .set({ state: 'disabled', revision })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', input.id)
            .where('revision', '=', input.expectedRevision)
            .where('state', '=', 'active')
            .returning('id')
            .executeTakeFirst()
          if (!changed) throw new RevisionConflictError()
          await ctx.trx
            .updateTable('aiPublication')
            .set((eb) => ({ state: 'cancelled', fence: eb('fence', '+', 1) }))
            .where('tenantId', '=', ctx.tenant.id)
            .where('subscriptionId', '=', input.id)
            .where('state', '=', 'pending')
            .execute()
          return { id: input.id, revision }
        },
        { authorizeReplay: requireDeliveryAdmin }
      )
    },
    replayDelivery(data: z.input<typeof DeliveryCommandSchema>) {
      const input = DeliveryCommandSchema.parse(data)
      return command(
        context,
        scope,
        'replayDelivery',
        input,
        async (ctx) => {
          await requireDeliveryAdmin(ctx)
          const row = await ctx.trx
            .selectFrom('aiPublication')
            .selectAll()
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', input.id)
            .executeTakeFirst()
          if (!row) throw new GatewayResourceNotFoundError()
          if (
            !['queued', 'quarantined'].includes(row.state) ||
            row.fence + 1 !== input.expectedRevision ||
            !(await authorized(ctx, row))
          )
            throw new RevisionConflictError()
          await ctx.trx
            .updateTable('aiPublication')
            .set({
              state: 'pending',
              availableAt: ctx.now,
              failures: 0,
              fence: row.fence + 1,
              deliveryId: null,
              jobId: null,
            })
            .where('tenantId', '=', ctx.tenant.id)
            .where('id', '=', input.id)
            .execute()
          return {
            id: input.id,
            revision: row.fence + 2,
            previousDeliveryId: row.deliveryId,
          }
        },
        { authorizeReplay: requireDeliveryAdmin }
      )
    },
    async listDeliveries(data: z.input<typeof DeliveryListSchema>) {
      const { after, limit, state } = DeliveryListSchema.parse(data)
      const { rows, organizationId } = await context.run(scope, async (ctx) => {
        await requireDeliveryAdmin(ctx)
        let query = ctx.trx
          .selectFrom('aiPublication')
          .selectAll()
          .where('tenantId', '=', ctx.tenant.id)
        if (after) query = query.where('id', '>', after)
        if (state) query = query.where('state', '=', state)
        const rows = await query
          .orderBy('id')
          .limit(limit + 1)
          .execute()
        return {
          rows,
          organizationId: await digest([
            ctx.tenant.installationId,
            ctx.tenant.id,
          ]),
        }
      })
      const { items, next } = page(rows, limit)
      const details = async (row: Publication) => {
        const { id, eventId, subscriptionId, jobId, deliveryId, failures } = row
        const delivery =
          deliveryId && host
            ? (await host.service.getDelivery(deliveryId))?.delivery
            : null
        if (
          delivery &&
          (delivery.organizationId !== organizationId ||
            delivery.deliveryId !== deliveryId)
        )
          throw new AccountingUnavailableError()
        return {
          id,
          eventId,
          subscriptionId,
          jobId,
          deliveryId,
          failures,
          revision: row.fence + 1,
          state: row.state,
          availableAt: checked(row.availableAt),
          deliveryStatus: delivery?.status ?? null,
          attempts: delivery?.attempts ?? null,
        }
      }
      const results = []
      for (let index = 0; index < items.length; index += 8) {
        results.push(
          ...(await Promise.all(items.slice(index, index + 8).map(details)))
        )
      }
      return DeliveryPageSchema.parse({ items: results, next })
    },
  }
}
