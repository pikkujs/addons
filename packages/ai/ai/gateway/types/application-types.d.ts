import type { InferenceRequest } from '../src/protocol.js'
import type { Resolve, Transport } from '../src/inference.js'
import type { Gateway, GatewaySession } from '@pikku/addon-ai/database'
import type {
  CoreConfig,
  CoreServices,
  CoreSingletonServices,
  CoreUserSession,
} from '@pikku/core/types'

export interface Config extends CoreConfig {
  directory: string
  gateway: import('../src/config.js').Config
  initialize: boolean
}
export interface UserSession extends CoreUserSession {
  ai?: GatewaySession['ai']
}
export interface SingletonServices extends CoreSingletonServices<Config> {
  aiGateway: Gateway
  resolveRoute: Resolve
  transport: Transport
  closeStore?: () => Promise<void>
}
export interface Services extends CoreServices<SingletonServices> {
  infer: (request: InferenceRequest) => Promise<Response>
  invokeAsOwner: (
    tenant: string,
    operation: string,
    data: unknown
  ) => Promise<unknown>
}
