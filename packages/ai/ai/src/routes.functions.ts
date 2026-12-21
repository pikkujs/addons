import { pikkuFunc } from '#pikku/addon/function'
import { ByIdSchema, PageSchema } from './database/contracts.js'
import { RouteOutput, DisableRouteSchema } from './database/discovery.js'
import { PutRouteSchema } from './database/management.js'
import { RoutePage, RevisionReceipt } from './schemas.js'
import { canManageTenant } from './permissions/model.js'

export const listRoutes = pikkuFunc({
  description: 'List configured model routes in this tenant.',
  input: PageSchema,
  output: RoutePage,
  auth: true,
  scopes: ['gateway:routes:read'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).listRoutes(input),
})

export const getRoute = pikkuFunc({
  description: 'Inspect a model route and its current revision.',
  input: ByIdSchema,
  output: RouteOutput,
  auth: true,
  scopes: ['gateway:routes:read'],

  readonly: true,
  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).getRoute(input),
})

export const putRoute = pikkuFunc({
  description:
    'Save a model route with a reference to a configured credential.',
  input: PutRouteSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:routes:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).putRoute(input),
})

export const disableRoute = pikkuFunc({
  description: 'Stop new requests to a model route.',
  input: DisableRouteSchema,
  output: RevisionReceipt,
  auth: true,
  scopes: ['gateway:routes:manage'],

  permissions: { canManageTenant },
  func: async ({ aiGateway }, input, { session }) =>
    aiGateway.forSession(session).disableRoute(input),
})
