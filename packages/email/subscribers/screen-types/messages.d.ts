import type { I18nString } from '@pikku/react'
import type en from '../messages/en.json'

/** Stands in for the host's compiled messages, so a screen naming a missing key fails the typecheck. */
export declare const m: {
  [Key in Exclude<keyof typeof en, '$schema'>]: (inputs?: Record<string, string | number>) => I18nString
}
