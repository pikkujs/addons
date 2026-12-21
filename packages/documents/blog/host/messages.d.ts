/**
 * What the screens expect of the host's `@/i18n/messages`: a function for every
 * key in `messages/en.json`. Used by `tsconfig.screens.json`, so a screen that
 * names a missing key fails the type check.
 */
import type { I18nString } from '@pikku/react'
import type en from '../messages/en.json'

export declare const m: {
  [Key in Exclude<keyof typeof en, '$schema'>]: (inputs?: Record<string, string>) => I18nString
}
