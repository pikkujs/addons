import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { VenafiTlsProtectCloudService } from '../src/venafi-tls-protect-cloud-api.service.js'

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {}

export interface SingletonServices extends CoreSingletonServices<Config> {}

// Built for each call from the caller's credential, so not a singleton.
export interface Services extends CoreServices<SingletonServices> {
  venafiTlsProtectCloud: VenafiTlsProtectCloudService
}
