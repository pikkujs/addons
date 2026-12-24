import {
  GatewayAccessDeniedError,
  GatewayResourceNotFoundError,
  InvalidGatewayRequestError,
  CursorExpiredError,
} from './errors.js'
import { z } from 'zod'
import { identifier } from '../catalog.js'
import { ByIdSchema, PageSchema, revision } from './contracts.js'
import {
  checked,
  digest,
  id,
  type AccountContext,
  type Context,
} from './store.js'
import { historicalModels } from './policies.js'
import { UsageEventSchema } from './usage-event.js'

export const EventFilterSchema = PageSchema.extend({
  keyId: identifier.optional(),
  subjectId: identifier.optional(),
  model: identifier.optional(),
  provider: identifier.optional(),
  from: revision.optional(),
  until: revision.optional(),
})
export const EventPageSchema = z.strictObject({
  items: z.array(UsageEventSchema),
  nextCursor: identifier,
  hasMore: z.boolean(),
})
const ttl = 7 * 86400000
async function visible(ctx: Context) {
  const { trx, tenant, actor } = ctx
  const allowed = await historicalModels(ctx)
  let query = trx
    .selectFrom('aiEvent')
    .select(['id', 'position', 'payload'])
    .where('tenantId', '=', tenant.id)
  if (!actor.grants.owner) query = query.where('keyId', '=', actor.key.id)
  if (allowed)
    query = allowed.length
      ? query.where('model', 'in', allowed)
      : query.where('model', '=', '')
  return { query, allowed }
}
export function feed(context: AccountContext) {
  return {
    getUsageEvent(data: z.input<typeof ByIdSchema>) {
      const { id } = ByIdSchema.parse(data)
      return context.run('gateway:usage:export', async (ctx) => {
        const { query } = await visible(ctx)
        const row = await query.where('id', '=', id).executeTakeFirst()
        if (!row) throw new GatewayResourceNotFoundError()
        return UsageEventSchema.parse(JSON.parse(row.payload))
      })
    },
    listUsageEvents(data: z.input<typeof EventFilterSchema>) {
      const { after, limit, ...filters } = EventFilterSchema.parse(data)
      return context.run('gateway:usage:export', async (ctx) => {
        const { trx, tenant, actor, now } = ctx
        const { keyId, subjectId, model, provider, from, until } = filters
        if (!actor.grants.owner && keyId && keyId !== actor.key.id)
          throw new GatewayAccessDeniedError()
        if (from !== undefined && until !== undefined && from >= until)
          throw new InvalidGatewayRequestError()
        const { query: base, allowed } = await visible(ctx)
        const binding = await digest({
          filters,
          caller: actor.key.id,
          owner: actor.grants.owner,
          allowed,
        })
        const last = after
          ? await trx
              .selectFrom('aiCursor')
              .selectAll()
              .where('tenantId', '=', tenant.id)
              .where('id', '=', after)
              .where('binding', '=', binding)
              .where('expiresAt', '>', now)
              .executeTakeFirst()
          : undefined
        if (after && !last) throw new CursorExpiredError()
        const position = checked(last?.position ?? 0)
        // The previous page reached its watermark. The next poll starts a new snapshot.
        const through =
          last && position < checked(last.through)
            ? checked(last.through)
            : tenant.position
        let query = base
          .where('position', '>', position)
          .where('position', '<=', through)
        if (keyId) query = query.where('keyId', '=', keyId)
        if (subjectId) query = query.where('subjectId', '=', subjectId)
        if (model) query = query.where('model', '=', model)
        if (provider) query = query.where('provider', '=', provider)
        if (from !== undefined) query = query.where('admittedAt', '>=', from)
        if (until !== undefined) query = query.where('admittedAt', '<', until)
        const rows = await query
          .orderBy('position')
          .limit(limit + 1)
          .execute()
        const hasMore = rows.length > limit
        const nextPosition = hasMore
          ? checked(rows[limit - 1]!.position)
          : through
        const items = rows
          .slice(0, limit)
          .map((r) => UsageEventSchema.parse(JSON.parse(r.payload)))
        if (
          last &&
          position === nextPosition &&
          checked(last.expiresAt) > now + ttl / 2
        )
          return { items, nextCursor: last.id, hasMore }
        const nextCursor = id('cur')
        await trx
          .insertInto('aiCursor')
          .values({
            tenantId: tenant.id,
            id: nextCursor,
            binding,
            position: nextPosition,
            through,
            expiresAt: checked(now + ttl),
          })
          .execute()
        return { items, nextCursor, hasMore }
      })
    },
  }
}
