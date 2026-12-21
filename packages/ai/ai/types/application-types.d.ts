import type { Gateway, GatewaySession } from '../src/database/index.js'
import type {
  CoreConfig,
  CoreServices,
  CoreSingletonServices,
  CoreUserSession,
} from '@pikku/core/types'

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {
  ai?: GatewaySession['ai']
}

export interface SingletonServices extends CoreSingletonServices<Config> {
  aiGateway: Gateway
}

export interface Services extends CoreServices<SingletonServices> {}
