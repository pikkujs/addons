import { pikkuFunc } from '#pikku/addon/function'
import { PutWebhookSchema } from './database/contracts.js'
import { RevisionReceipt } from './schemas.js'
import { canManageTenant } from './permissions/model.js'
import {
  DeliveryCommandSchema,
  DeliveryListSchema,
  DeliveryPageSchema,
  ReplayReceiptSchema,
} from './database/delivery.js'

export const putWebhook = pikkuFunc({
  description: 'Subscribe an approved tenant destination to accounting events.',
  input: PutWebhookSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:delivery:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).putWebhook(input),
})

export const disableWebhook = pikkuFunc({
  description: 'Stop future handoffs for a subscription.',
  input: DeliveryCommandSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:delivery:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).disableWebhook(input),
})

export const listDeliveries = pikkuFunc({
  description: 'Inspect the handoff and the Pikku delivery status.',
  input: DeliveryListSchema,
  output: DeliveryPageSchema,
  auth: true,
  scopes: ['gateway:delivery:manage'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listDeliveries(input),
})

export const replayDelivery = pikkuFunc({
  description: 'Request a fresh signed delivery of the original event.',
  input: DeliveryCommandSchema,
  output: ReplayReceiptSchema,
  auth: true,
  scopes: ['gateway:delivery:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).replayDelivery(input),
})
