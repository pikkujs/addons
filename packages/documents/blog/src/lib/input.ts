import { refuse } from './errors.js'

/*
 * The checks a function body makes on its input. The runtime validates input
 * against the JSON Schema generated from the zod schema, which carries shapes,
 * patterns, lengths, enums and numeric bounds only: rules that need code are
 * enforced here.
 */

export const MAX_PATH_LENGTH = 255
export const MAX_TAG_LENGTH = 50

const SLUG = /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u
const CONTROL = /\p{Cc}/u

const invalid = (detail: string) => refuse('INVALID_INPUT', detail)

/** Postgres cannot store a NUL in text. */
export const requireText = (value: string, field: string): string => {
  if (value.includes('\u0000')) throw invalid(`${field} contains a NUL character`)
  return value
}

export const requireLine = (value: string, field: string): string => {
  const line = value.trim()
  if (!line) throw invalid(`${field} is required`)
  if (CONTROL.test(line)) throw invalid(`${field} must be a single line without control characters`)
  return line
}

export const requireSlug = (slug: string): string => {
  if (!SLUG.test(slug) || slug !== slug.toLowerCase() || slug !== slug.normalize('NFC')) {
    throw invalid('slug is lower-case letters and digits, in words joined by single hyphens')
  }
  return slug
}

/**
 * A name shown to the public, of an author or a commenter. An `@` is refused so
 * that an email address cannot become a byline.
 */
export const requireDisplayName = (value: string, field: string): string => {
  const name = requireLine(value, field)
  if (name.normalize('NFKC').includes('@')) {
    throw invalid(`${field} is shown to the public, so it cannot be an email address or contain @`)
  }
  return name
}

/** An http(s) URL, or a reference without a scheme. `javascript:` and `data:` are refused. */
export const requireReference = (value: string, field: string): string => {
  const reference = value.trim()
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(reference)?.[1]?.toLowerCase()
  if (!reference || /[\s\p{Cc}\\<>"]/u.test(reference) || (scheme && scheme !== 'http' && scheme !== 'https')) {
    throw invalid(`${field} is an http(s) URL or an asset reference without a scheme`)
  }
  return reference
}

/**
 * The one spelling of an old path, applied both when it is stored and when it is
 * looked up: percent-escapes decoded, NFC, no trailing slash. A query string is
 * part of the path, for old addresses such as `/?p=12`.
 */
export const normalizePath = (value: string): string => {
  let decoded: string
  try {
    decoded = decodeURI(value.trim()).normalize('NFC')
  } catch {
    throw invalid('originalPath has a malformed percent-escape')
  }
  if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('#') || /[\p{Cc}\\]/u.test(decoded)) {
    throw invalid('originalPath is a path on the site, starting with one /, without a host or fragment')
  }
  const queryStart = decoded.indexOf('?')
  let path = queryStart === -1 ? decoded : decoded.slice(0, queryStart)
  const query = queryStart === -1 ? '' : decoded.slice(queryStart)
  let end = path.length
  while (end > 1 && path[end - 1] === '/') end--
  path = path.slice(0, end)
  const normalized = `${path}${query}`.replace(/%[0-9a-f]{2}/gi, (escape) => escape.toUpperCase())
  if (normalized.length > MAX_PATH_LENGTH) throw invalid(`originalPath is at most ${MAX_PATH_LENGTH} characters`)
  return normalized
}

/** Lower-casing can lengthen a string, so the length is checked on the stored spelling. */
export const normalizeTag = (tag: string): string => {
  const normalized = requireLine(tag.normalize('NFC').replace(/[ \t]+/g, ' '), 'a tag').toLowerCase()
  if ([...normalized].length > MAX_TAG_LENGTH) throw invalid(`a tag is at most ${MAX_TAG_LENGTH} characters`)
  return normalized
}

export const normalizeTags = (tags: string[]): string[] => [...new Set(tags.map(normalizeTag))].sort()

/** A UTC instant in the stored shape. `Date` rolls 30 February over to March, so the date is compared back. */
export const requireInstant = (value: string, field: string): string => {
  const time = Date.parse(value)
  const iso = Number.isNaN(time) ? '' : new Date(time).toISOString()
  if (iso.slice(0, 16) !== value.slice(0, 16)) throw invalid(`${field} is not a UTC instant, e.g. 2026-03-30T09:00:00Z`)
  return iso
}
