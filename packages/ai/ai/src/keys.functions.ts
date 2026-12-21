import { pikkuFunc } from '#pikku/addon/function'
import { ByIdSchema, PageSchema } from './database/contracts.js'
import {
  KeyDetailsSchema,
  CreateKeySchema,
  IssueReceiptSchema,
  KeyReceiptSchema,
  RotateKeySchema,
  UpdateKeySchema,
  RevokeKeySchema,
} from './database/keys.js'
import { KeyPage } from './schemas.js'
import { canUseGateway, canManageTenant } from './permissions/model.js'

export const listKeys = pikkuFunc({
  description: 'List key bindings and states without credentials.',
  input: PageSchema,
  output: KeyPage,
  auth: true,
  scopes: ['gateway:keys:read'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listKeys(input),
})

export const getKey = pikkuFunc({
  description: 'Inspect an authorized key binding and its current grants.',
  input: ByIdSchema,
  output: KeyDetailsSchema,
  auth: true,
  scopes: ['gateway:keys:read'],

  readonly: true,
  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getKey(input),
})

export const createKey = pikkuFunc({
  description: 'Issue a bounded credential and return its secret once.',
  input: CreateKeySchema,
  output: IssueReceiptSchema,
  auth: true,
  scopes: ['gateway:keys:issue'],

  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).createKey(input),
})

export const rotateKey = pikkuFunc({
  description:
    'Replace a credential while preserving its historical allowance.',
  input: RotateKeySchema,
  output: IssueReceiptSchema,
  auth: true,
  scopes: ['gateway:keys:issue'],

  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).rotateKey(input),
})

export const updateKey = pikkuFunc({
  description: 'Update grants or pause an active credential.',
  input: UpdateKeySchema,
  output: KeyReceiptSchema,
  auth: true,
  scopes: ['gateway:keys:manage'],

  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).updateKey(input),
})

export const revokeKey = pikkuFunc({
  description: 'Permanently revoke a credential and its overlapping leases.',
  input: RevokeKeySchema,
  output: KeyReceiptSchema,
  auth: true,
  scopes: ['gateway:keys:manage'],

  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).revokeKey(input),
})
