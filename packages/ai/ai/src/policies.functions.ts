import { pikkuFunc } from '#pikku/addon/function'
import { ByIdSchema, PageSchema } from './database/contracts.js'
import { CreateBudgetSchema } from './database/management.js'
import {
  BudgetDetailsSchema,
  UpdateBudgetSchema,
  RetireBudgetSchema,
  ApplyPolicySchema,
} from './database/policies.js'
import { BudgetPage, PolicyReceipt, RevisionReceipt } from './schemas.js'
import { canUseGateway, canManageTenant } from './permissions/model.js'

export const listBudgets = pikkuFunc({
  description: 'List budget rules and revisions in this tenant.',
  input: PageSchema,
  output: BudgetPage,
  auth: true,
  scopes: ['gateway:budgets:read'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listBudgets(input),
})

export const getBudget = pikkuFunc({
  description: 'Inspect an authorized budget rule.',
  input: ByIdSchema,
  output: BudgetDetailsSchema,
  auth: true,
  scopes: ['gateway:budgets:read'],

  readonly: true,
  permissions: { canUseGateway },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getBudget(input),
})

export const createBudget = pikkuFunc({
  description: 'Add a spending limit to the tenant or selected dimensions.',
  input: CreateBudgetSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:budgets:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).createBudget(input),
})

export const updateBudget = pikkuFunc({
  description: 'Change a standalone spending limit without resetting usage.',
  input: UpdateBudgetSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:budgets:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).updateBudget(input),
})

export const retireBudget = pikkuFunc({
  description: 'Retire a standalone spending limit.',
  input: RetireBudgetSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:budgets:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).retireBudget(input),
})

export const applyPolicy = pikkuFunc({
  description: 'Replace the rules owned by one subject policy.',
  input: ApplyPolicySchema,
  output: PolicyReceipt,
  auth: true,
  scopes: ['gateway:policies:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).applyPolicy(input),
})
