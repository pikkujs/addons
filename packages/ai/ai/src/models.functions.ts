import { pikkuFunc } from '#pikku/addon/function'
import { PageSchema } from './database/contracts.js'
import {
  ModelInput,
  ModelOutput,
  UsageFilterSchema,
  UsageSummarySchema,
  PriceOutput,
  EstimateInput,
  EstimateOutput,
} from './database/discovery.js'
import {
  ImportPricesSchema,
  ActivatePricesSchema,
} from './database/management.js'
import {
  ModelPage,
  PricePage,
  ImportReceipt,
  ActivationReceipt,
} from './schemas.js'
import {
  canInspectCurrentKey,
  canUseGateway,
  canManageTenant,
} from './permissions/model.js'

export const listModels = pikkuFunc({
  description: 'List enabled models with active prices available to this key.',
  input: PageSchema,
  output: ModelPage,
  auth: true,
  scopes: ['gateway:models:read'],
  expose: true,
  remote: true,
  mcp: true,
  readonly: true,
  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listModels(input),
})

export const getModelCapabilities = pikkuFunc({
  description: 'Inspect supported endpoints and limits for an approved model.',
  input: ModelInput,
  output: ModelOutput,
  auth: true,
  scopes: ['gateway:models:read'],
  expose: true,
  remote: true,
  mcp: true,
  readonly: true,
  permissions: { canInspectCurrentKey },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getModelCapabilities(input),
})

export const estimateCost = pikkuFunc({
  description:
    'Calculate a conservative cost bound in USD micros from token counts.',
  input: EstimateInput,
  output: EstimateOutput,
  auth: true,
  scopes: ['gateway:prices:read'],
  expose: true,
  remote: true,
  mcp: true,
  readonly: true,
  permissions: { canInspectCurrentKey },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).estimateCost(input),
})

export const getUsageSummary = pikkuFunc({
  description: 'Summarize usage within a bounded time window.',
  input: UsageFilterSchema,
  output: UsageSummarySchema,
  auth: true,
  scopes: ['gateway:usage:read'],
  expose: true,
  remote: true,
  mcp: true,
  readonly: true,
  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getUsageSummary(input),
})

export const getPrice = pikkuFunc({
  description: 'Inspect the price bands that apply to an approved model.',
  input: ModelInput,
  output: PriceOutput,
  auth: true,
  scopes: ['gateway:prices:read'],

  readonly: true,
  permissions: { canInspectCurrentKey },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getPrice(input),
})

export const listPriceVersions = pikkuFunc({
  description: 'List reviewed price versions and identify the active snapshot.',
  input: PageSchema,
  output: PricePage,
  auth: true,
  scopes: ['gateway:prices:read'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listPriceVersions(input),
})

export const importPrices = pikkuFunc({
  description: 'Import a reviewed price snapshot without activating it.',
  input: ImportPricesSchema,
  output: ImportReceipt,
  auth: true,
  scopes: ['gateway:prices:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).importPrices(input),
})

export const activatePrices = pikkuFunc({
  description: 'Switch to a reviewed price snapshot for future requests.',
  input: ActivatePricesSchema,
  output: ActivationReceipt,
  auth: true,
  scopes: ['gateway:prices:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).activatePrices(input),
})
