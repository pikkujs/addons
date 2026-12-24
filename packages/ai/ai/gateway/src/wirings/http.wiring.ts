import { ref } from '#pikku/function'
import { wireHTTP, wireHTTPRoutes, defineHTTPRoutes } from '#pikku/http'
import { authBearer, pikkuMiddleware } from '#pikku/middleware'
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnprocessableContentError,
} from '#pikku/error'
import type { SingletonServices } from '../../types/application-types.js'
import {
  chatCompletions,
  createResponse,
} from '../functions/inference.function.js'
import { models } from '../functions/models.function.js'
import { rpcCaller } from '../functions/rpc.function.js'
import { GatewayRequest } from '../request.js'

const authenticate = authBearer({
  verify: (token, services) =>
    (services as SingletonServices).aiGateway.authenticate(token),
})
const inferenceOnly = pikkuMiddleware(async (_, { http }, next) => {
  const request = http?.request
  if (!(request instanceof GatewayRequest) || request.listener !== 'inference')
    throw new NotFoundError()
  if (request.method() === 'post' && Object.keys(request.query()).length)
    throw new BadRequestError()
  try {
    return await next()
  } catch (error) {
    // OpenAI treats invalid JSON and schema violations as bad requests.
    if (error instanceof UnprocessableContentError) throw new BadRequestError()
    throw error
  }
})
const managementOnly = pikkuMiddleware(async (_, { http }, next) => {
  const request = http?.request
  if (!(request instanceof GatewayRequest) || request.listener !== 'management')
    throw new NotFoundError()
  return next()
})

const consumerKey = pikkuMiddleware(
  async ({ aiGateway }, { getSession }, next) => {
    if (aiGateway.isAdministrator(await getSession?.()))
      throw new ForbiddenError()
    return next()
  }
)

const inferenceRoutes = defineHTTPRoutes({
  basePath: '/v1',
  auth: true,
  middleware: [inferenceOnly, authenticate, consumerKey],
  routes: {
    chat: { method: 'post', route: '/chat/completions', func: chatCompletions },
    responses: { method: 'post', route: '/responses', func: createResponse },
    models: { method: 'get', route: '/models', func: models },
    capabilities: {
      method: 'get',
      route: '/model-capabilities/:model',
      func: ref('ai:getModelCapabilities'),
    },
    budget: {
      method: 'get',
      route: '/budget-status',
      func: ref('ai:getBudgetStatus'),
    },
    estimate: {
      method: 'post',
      route: '/cost-estimates',
      func: ref('ai:estimateCost'),
    },
  },
})
wireHTTPRoutes({ routes: { inference: inferenceRoutes } })
wireHTTP({
  middleware: [managementOnly, authenticate],
  method: 'post',
  route: '/rpc/:rpcName',
  func: rpcCaller,
})
