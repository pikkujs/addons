import { refuse } from './errors.js'
import { email, locale, personName } from './schemas.js'

/*
 * The runtime validates input against the JSON Schema generated from the zod
 * schema. An address and a name end up in mail headers and bodies, so a function
 * body checks them again.
 */

export const requireEmail = (value: string): string => {
  const normalized = value.toLowerCase()
  if (!email.safeParse(normalized).success) throw refuse('INVALID_INPUT', 'email is not one mail address')
  return normalized
}

export const requireName = (value: string): string => {
  const name = value.trim()
  if (!personName.safeParse(name).success) throw refuse('INVALID_INPUT', 'name has characters it may not have')
  return name
}

export const requireLocale = (value: string): string => {
  if (!locale.safeParse(value).success) throw refuse('INVALID_INPUT', 'locale is not a language tag')
  return value
}

export const unique = (values: readonly string[]): string[] => [...new Set(values)].sort()
