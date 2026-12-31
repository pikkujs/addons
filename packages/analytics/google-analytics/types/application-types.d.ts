import type { CoreConfig, CoreServices, CoreSingletonServices, CoreUserSession } from '@pikku/core/types'
import type { GoogleAnalyticsService } from '../src/google-analytics-api.service.js'
import type { GoogleAnalyticsReportingService } from '../src/google-analytics-reporting.service.js'

export interface Config extends CoreConfig {}

export interface UserSession extends CoreUserSession {}

export interface SingletonServices extends CoreSingletonServices<Config> {
  googleAnalytics: GoogleAnalyticsService
}

// Built for each call from the caller's credential, so not a singleton.
export interface Services extends CoreServices<SingletonServices> {
  googleAnalyticsReporting?: GoogleAnalyticsReportingService
}
