import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { FsomeService } from '../src/fsome-api.service.js'

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {}

export interface SingletonServices extends CoreSingletonServices<Config> {}

// Built per call from the caller's own key, so it is not a singleton.
export interface Services extends CoreServices<SingletonServices> {
  fsome: FsomeService
}
