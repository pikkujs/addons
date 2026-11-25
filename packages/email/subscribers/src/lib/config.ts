import { InternalServerError, MissingServiceError } from '@pikku/core/errors'
import type { SingletonServices } from '../../types/application-types.d.js'

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

type Configured = Pick<SingletonServices, 'variables'>

const read = async (services: Configured, name: string): Promise<string | undefined> => {
  const value = await services.variables.get(name)
  return typeof value === 'string' && value !== '' ? value : undefined
}

/** A configured page address: https, or http on this machine for development. */
export const parsePageUrl = (name: string, value: string): URL => {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new InternalServerError(`${name} is not a URL`)
  }
  const secure = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.includes(url.hostname))
  if (!secure || url.username || url.password) throw new InternalServerError(`${name} must be an https URL`)
  return url
}

export const withToken = (base: URL, token: string): string => {
  const url = new URL(base)
  url.searchParams.set('token', token)
  return url.toString()
}

export const requirePageUrl = async (services: Configured, name: string): Promise<URL> => {
  const value = await read(services, name)
  if (!value) throw new InternalServerError(`${name} is not set`)
  return parsePageUrl(name, value)
}

export const optionalPageUrl = async (services: Configured, name: string): Promise<URL | undefined> => {
  const value = await read(services, name)
  return value ? parsePageUrl(name, value) : undefined
}

/** A configured mail address, refused when it could add a header or a second recipient. */
export const optionalAddress = async (services: Configured, name: string, pattern: RegExp): Promise<string | undefined> => {
  const value = await read(services, name)
  if (value === undefined) return undefined
  if (!pattern.test(value)) throw new InternalServerError(`${name} is not a single mail address`)
  return value
}

/** `address@host`, or `Display Name <address@host>`. */
export const SENDER_PATTERN =
  /^(?:[^\u0000-\u001f\u007f<>,;@"]{1,100} <[^\s\u0000-\u001f\u007f<>,;@"]+@[^\s\u0000-\u001f\u007f<>,;@"]+>|[^\s\u0000-\u001f\u007f<>,;@"]+@[^\s\u0000-\u001f\u007f<>,;@"]+)$/

export const RECIPIENT_PATTERN = /^[^\s\u0000-\u001f\u007f<>,;@"]+@[^\s\u0000-\u001f\u007f<>,;@"]+$/

export const requireEmails = (services: Pick<SingletonServices, 'subscribersEmails'>) => {
  if (!services.subscribersEmails) throw new MissingServiceError('subscribersEmails')
  return services.subscribersEmails
}

export const requireEmailService = (services: Pick<SingletonServices, 'emailService'>) => {
  if (!services.emailService) throw new MissingServiceError('emailService')
  return services.emailService
}
