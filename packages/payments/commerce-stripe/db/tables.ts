import { defineTables } from '@pikku/core/db'

/**
 * The tables this addon ships. `pikku db export` publishes them as plain JSON,
 * and the consumer's `pikku db generate` writes the migration for its engine.
 *
 * Every name carries the prefix the consumer wires the addon under, so it must
 * be wired as `payment`.
 *
 * This replaces the hand-written SQL in `db/sqlite` and `db/postgres` that 0.2.x
 * shipped. Names, types, nullability, defaults and index names are kept as that
 * SQL had them, so an app that already ran it gets no new migration for them.
 *
 * Money is an integer in the currency's minor unit. Booleans are integers 0/1,
 * as they were in the SQL, so the column type does not change underneath an
 * app that already has rows. Timestamps are ISO strings in text columns for the
 * same reason.
 */

const id = { type: 'text', primaryKey: true, required: true } as const
const text = { type: 'text' } as const
const requiredText = { type: 'text', required: true } as const
const integer = { type: 'integer' } as const
const requiredInteger = { type: 'integer', required: true } as const
const integerDefault = (value: number) =>
  ({ type: 'integer', required: true, default: value }) as const

export const tables = defineTables({
  paymentCustomer: {
    columns: {
      id,
      ownerType: text,
      ownerId: text,
      stripeCustomerId: requiredText,
      email: text,
      createdAt: requiredText,
      /** Which Stripe account this customer belongs to; null is the default account. */
      stripeAccount: text,
    },
    indexes: [
      {
        columns: ['stripeCustomerId'],
        unique: true,
        name: 'payment_customer_stripe_id_unique',
      },
      // One customer per owner per account. The default account is null, and
      // null never equals null in a unique index, so it gets its own index.
      {
        columns: ['ownerType', 'ownerId', 'stripeAccount'],
        unique: true,
        name: 'payment_customer_owner_account_unique',
        where: {
          sqlite: 'stripe_account IS NOT NULL',
          postgres: 'stripe_account IS NOT NULL',
        },
      },
      {
        columns: ['ownerType', 'ownerId'],
        unique: true,
        name: 'payment_customer_owner_default_unique',
        where: {
          sqlite: 'stripe_account IS NULL',
          postgres: 'stripe_account IS NULL',
        },
      },
      { columns: ['email'], name: 'payment_customer_email' },
    ],
  },
  paymentProduct: {
    columns: {
      id,
      slug: requiredText,
      name: requiredText,
      description: text,
      imageUrl: text,
      requiresShipping: integerDefault(1),
      active: integerDefault(1),
      stripeProductId: text,
      metadata: text,
      createdAt: requiredText,
      updatedAt: requiredText,
    },
    indexes: [
      { columns: ['slug'], unique: true, name: 'payment_product_slug_unique' },
      { columns: ['active'], name: 'payment_product_active' },
    ],
  },
  paymentVariant: {
    columns: {
      id,
      productId: requiredText,
      name: requiredText,
      sku: text,
      amountMinor: requiredInteger,
      currency: requiredText,
      /** Null means stock is not tracked for this variant. */
      stock: integer,
      position: integerDefault(0),
      active: integerDefault(1),
      stripePriceId: text,
      createdAt: requiredText,
      updatedAt: requiredText,
    },
    indexes: [
      { columns: ['productId'], name: 'payment_variant_product_id' },
      { columns: ['sku'], unique: true, name: 'payment_variant_sku_unique' },
    ],
  },
  paymentShippingRate: {
    columns: {
      id,
      name: requiredText,
      amountMinor: requiredInteger,
      currency: requiredText,
      deliveryMinDays: integer,
      deliveryMaxDays: integer,
      position: integerDefault(0),
      active: integerDefault(1),
      stripeShippingRateId: text,
      createdAt: requiredText,
      updatedAt: requiredText,
    },
    indexes: [{ columns: ['active'], name: 'payment_shipping_rate_active' }],
  },
  paymentCart: {
    columns: {
      id,
      token: requiredText,
      ownerType: text,
      ownerId: text,
      email: text,
      status: { ...requiredText, enum: ['open', 'converted', 'abandoned'] },
      createdAt: requiredText,
      updatedAt: requiredText,
      /** Which Stripe account this cart belongs to; null is the default account. */
      stripeAccount: text,
    },
    indexes: [
      { columns: ['token'], unique: true, name: 'payment_cart_token_unique' },
      { columns: ['ownerType', 'ownerId'], name: 'payment_cart_owner' },
    ],
  },
  paymentCartItem: {
    columns: {
      id,
      cartId: requiredText,
      variantId: requiredText,
      quantity: requiredInteger,
      createdAt: requiredText,
      updatedAt: requiredText,
    },
    indexes: [
      {
        columns: ['cartId', 'variantId'],
        unique: true,
        name: 'payment_cart_item_unique',
      },
    ],
  },
  paymentOrder: {
    columns: {
      id,
      customerId: text,
      cartId: text,
      email: text,
      stripeCheckoutSessionId: text,
      stripePaymentIntentId: text,
      amountMinor: requiredInteger,
      amountRefundedMinor: integerDefault(0),
      currency: requiredText,
      status: {
        ...requiredText,
        enum: [
          'pending',
          'authorized',
          'processing',
          'paid',
          'failed',
          'expired',
          'refunded',
        ],
      },
      captureMethod: {
        ...requiredText,
        default: 'automatic',
        enum: ['automatic', 'manual'],
      },
      /** What was actually taken, when a manual capture took less than authorized. */
      amountCapturedMinor: integer,
      fulfillmentStatus: {
        ...requiredText,
        default: 'not_required',
        enum: ['not_required', 'unfulfilled', 'fulfilled'],
      },
      shippingName: text,
      shippingLine1: text,
      shippingLine2: text,
      shippingCity: text,
      shippingState: text,
      shippingPostalCode: text,
      shippingCountry: text,
      disputeStatus: { ...text, enum: ['open', 'won', 'lost'] },
      trackingNumber: text,
      trackingUrl: text,
      shippedAt: text,
      metadata: text,
      createdAt: requiredText,
      updatedAt: requiredText,
      /** Which Stripe account this order was created on; null is the default account. */
      stripeAccount: text,
    },
    indexes: [
      {
        columns: ['stripeCheckoutSessionId'],
        unique: true,
        name: 'payment_order_session_unique',
      },
      { columns: ['customerId'], name: 'payment_order_customer_id' },
      { columns: ['status'], name: 'payment_order_status' },
      {
        columns: ['fulfillmentStatus'],
        name: 'payment_order_fulfillment_status',
      },
    ],
  },
  paymentOrderItem: {
    columns: {
      id,
      orderId: requiredText,
      variantId: text,
      /** Snapshot, so an order still reads correctly after the product is renamed. */
      name: requiredText,
      sku: text,
      quantity: requiredInteger,
      unitAmountMinor: requiredInteger,
      currency: requiredText,
      requiresShipping: integerDefault(0),
    },
    indexes: [
      { columns: ['orderId'], name: 'payment_order_item_order_id' },
      { columns: ['variantId'], name: 'payment_order_item_variant_id' },
    ],
  },
  paymentRefund: {
    columns: {
      id,
      orderId: requiredText,
      amountMinor: requiredInteger,
      reason: text,
      createdAt: requiredText,
    },
    indexes: [{ columns: ['orderId'], name: 'payment_refund_order_id' }],
  },
  paymentWebhookEvent: {
    columns: {
      id,
      type: requiredText,
      status: requiredText,
      receivedAt: requiredText,
    },
    indexes: [{ columns: ['type'], name: 'payment_webhook_event_type' }],
  },
})
