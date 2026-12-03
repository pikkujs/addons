import SQLite from 'better-sqlite3'
import { CamelCasePlugin, Kysely, SqliteDialect } from 'kysely'
import { compilePikkuSchemas } from '@pikku/kysely'
import type { PaymentDatabase } from '@pikku/addon-commerce-stripe/types'
import { SessionPaymentOwner, applyStripeWebhookEvent, receiveStripeWebhook } from '@pikku/addon-commerce-stripe'
import type { PaymentOwner } from '@pikku/addon-commerce-stripe'
import { tables } from '../../db/tables.js'

/**
 * A real database on the addon's own table declaration, compiled to SQLite the
 * way a consumer's `pikku db generate` compiles it, so a test proves the
 * declaration and the Kysely types agree rather than proving a mock agrees with
 * itself. The CamelCasePlugin is how a consumer maps the snake_case columns
 * onto the camelCase `PaymentDatabase` interface, so it belongs here too.
 */
const SCHEMA_SQL = compilePikkuSchemas(
  new Kysely<any>({ dialect: new SqliteDialect({ database: new SQLite(':memory:') }) }),
  [{ name: '@pikku/addon-commerce-stripe', tables }]
)

export const applyMigrations = (sqlite: SQLite.Database) => {
  sqlite.exec(SCHEMA_SQL)
}

export const createTestDb = () => {
  const sqlite = new SQLite(':memory:')
  applyMigrations(sqlite)
  return new Kysely<PaymentDatabase>({
    dialect: new SqliteDialect({ database: sqlite }),
    plugins: [new CamelCasePlugin()],
  })
}

export const createLogger = () => ({
  warned: [] as string[],
  errored: [] as string[],
  debugged: [] as string[],
  warn(message: string) {
    this.warned.push(message)
  },
  error(message: string) {
    this.errored.push(message)
  },
  debug(message: string) {
    this.debugged.push(message)
  },
})

export type StripePost = {
  path: string
  body: Record<string, any>
  idempotencyKey?: string
}

/**
 * The service bag a function receives, with Stripe replaced by a recorder.
 * `replies` maps a path prefix onto the object Stripe would have returned, so a
 * test says what Stripe answers and then asserts on what was asked.
 */
export const createServices = (
  kysely: Kysely<PaymentDatabase>,
  options: {
    replies?: Record<string, unknown | ((post: StripePost) => unknown)>
    fail?: string
    paymentOwner?: PaymentOwner
  } = {}
) => {
  const posts: StripePost[] = []
  const logger = createLogger()
  const replyFor = (post: StripePost) => {
    for (const [prefix, reply] of Object.entries(options.replies ?? {})) {
      if (post.path.startsWith(prefix)) {
        return typeof reply === 'function' ? reply(post) : reply
      }
    }
    return { id: `stripe_${posts.length}` }
  }
  const stripeApi = {
    post: async (path: string, body: Record<string, any> = {}, idempotencyKey?: string) => {
      const post = { path, body, idempotencyKey }
      posts.push(post)
      if (options.fail && path.startsWith(options.fail)) {
        throw new Error(`Stripe POST ${path} failed (402): declined`)
      }
      return replyFor(post)
    },
    get: async (path: string) => replyFor({ path, body: {} }),
  }
  const paymentOwner = options.paymentOwner ?? new SessionPaymentOwner()
  return {
    posts,
    logger,
    stripeApi,
    kysely,
    services: { stripeApi, stripeApiFor: () => stripeApi, kysely, logger, paymentOwner } as any,
  }
}

const NOW = '2026-08-31T12:00:00.000Z'

export const seedProduct = async (
  kysely: Kysely<PaymentDatabase>,
  options: {
    requiresShipping?: boolean
    stock?: number | null
    amountMinor?: number
  } = {}
) => {
  const productId = crypto.randomUUID()
  const variantId = crypto.randomUUID()
  await kysely
    .insertInto('paymentProduct')
    .values({
      id: productId,
      slug: `p-${productId.slice(0, 8)}`,
      name: 'Kettle',
      description: null,
      imageUrl: null,
      requiresShipping: (options.requiresShipping ?? true) ? 1 : 0,
      active: 1,
      stripeProductId: 'prod_test',
      metadata: null,
      createdAt: NOW,
      updatedAt: NOW,
    })
    .execute()
  await kysely
    .insertInto('paymentVariant')
    .values({
      id: variantId,
      productId,
      name: 'Standard',
      sku: `sku-${variantId.slice(0, 8)}`,
      amountMinor: options.amountMinor ?? 2500,
      currency: 'eur',
      stock: options.stock === undefined ? 10 : options.stock,
      position: 0,
      active: 1,
      stripePriceId: 'price_test',
      createdAt: NOW,
      updatedAt: NOW,
    })
    .execute()
  return { productId, variantId }
}

export const seedCartOrder = async (
  kysely: Kysely<PaymentDatabase>,
  variantId: string,
  options: { captureMethod?: 'automatic' | 'manual'; quantity?: number } = {}
) => {
  const cartId = crypto.randomUUID()
  const orderId = crypto.randomUUID()
  const sessionId = `cs_${orderId.slice(0, 8)}`
  await kysely
    .insertInto('paymentCart')
    .values({
      id: cartId,
      token: crypto.randomUUID(),
      ownerType: null,
      ownerId: null,
      email: null,
      status: 'open',
      createdAt: NOW,
      updatedAt: NOW,
    })
    .execute()
  await kysely
    .insertInto('paymentOrder')
    .values({
      id: orderId,
      customerId: null,
      cartId,
      email: null,
      stripeCheckoutSessionId: sessionId,
      stripePaymentIntentId: null,
      amountMinor: 2500,
      amountRefundedMinor: 0,
      currency: 'eur',
      status: 'pending',
      captureMethod: options.captureMethod ?? 'automatic',
      amountCapturedMinor: null,
      fulfillmentStatus: 'unfulfilled',
      shippingName: null,
      shippingLine1: null,
      shippingLine2: null,
      shippingCity: null,
      shippingState: null,
      shippingPostalCode: null,
      shippingCountry: null,
      disputeStatus: null,
      trackingNumber: null,
      trackingUrl: null,
      shippedAt: null,
      metadata: null,
      createdAt: NOW,
      updatedAt: NOW,
    })
    .execute()
  await kysely
    .insertInto('paymentOrderItem')
    .values({
      id: crypto.randomUUID(),
      orderId,
      variantId,
      name: 'Kettle — Standard',
      sku: null,
      quantity: options.quantity ?? 2,
      unitAmountMinor: 2500,
      currency: 'eur',
      requiresShipping: 1,
    })
    .execute()
  return { cartId, orderId, sessionId }
}

/**
 * The webhook resolves its signer per account; a single-account test hands the
 * same signer back for any account.
 */
export const signatureServices = <T>(stripeSignature: T) => ({
  stripeSignature,
  stripeSignatureFor: () => stripeSignature,
})

/**
 * What the webhook source does with one delivery: `receiveStripeWebhook`
 * verifies it, then the trigger `applyStripeWebhookEvent` applies each event.
 */
export const deliverWebhook = async (services: any, body: string, signature: string | null) => {
  const received = await receiveStripeWebhook.func(
    services,
    {
      body: new TextEncoder().encode(body),
      headers: signature ? { 'stripe-signature': signature } : {},
      query: {},
      method: 'post',
      url: '/webhooks/stripe',
    },
    {} as any
  )
  if (!('events' in received)) {
    throw new Error('expected events')
  }
  const [event] = received.events
  const { processed } = await applyStripeWebhookEvent.func(services, event!.data as any, {} as any)
  return { received: true, eventId: event!.id!, type: event!.name, processed }
}
