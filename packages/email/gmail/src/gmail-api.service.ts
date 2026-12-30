import type { EmailService, SendEmailInput, SendEmailResult } from '@pikku/core/services'
import { UnauthorizedError } from '@pikku/core/errors'
import { toGmailRaw } from './gmail-mime.js'

const GMAIL_BASE_URL = 'https://gmail.googleapis.com/gmail/v1'

export const GMAIL_OAUTH2_CONFIG = {
  tokenSecretId: 'GMAIL_TOKENS',
  authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  scopes: [
    'https://mail.google.com/',
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/gmail.compose',
    'https://www.googleapis.com/auth/gmail.labels',
  ],
  additionalParams: {
    access_type: 'offline',
    prompt: 'consent',
  },
}

export interface RequestOptions {
  body?: unknown
  qs?: Record<string, string | number | boolean | undefined>
}

const toHeader = (value?: string | string[]): string | undefined => {
  if (value === undefined) return undefined
  return Array.isArray(value) ? value.join(', ') : value
}

export interface GmailCredentialResolver {
  getCredential<T = unknown>(name: string): Promise<T | null>
}

export class GmailService implements EmailService {
  constructor(
    private credentials: GmailCredentialResolver,
    private defaultFrom?: string
  ) {}

  /**
   * The access token is owned and refreshed by the platform credential service,
   * so it is resolved per-request rather than cached on the service.
   */
  private async authorization(): Promise<string> {
    const cred = await this.credentials.getCredential<{ accessToken: string }>(
      'gmailOAuth'
    )
    if (!cred?.accessToken) {
      throw new UnauthorizedError('No Gmail connection — connect Gmail first')
    }
    return `Bearer ${cred.accessToken}`
  }

  async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    endpoint: string,
    options?: RequestOptions
  ): Promise<T> {
    const url = new URL(`${GMAIL_BASE_URL}${endpoint}`)

    if (options?.qs) {
      for (const [key, value] of Object.entries(options.qs)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value))
        }
      }
    }

    const response = await fetch(url.toString(), {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: await this.authorization(),
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Gmail API error (${response.status}): ${errorText}`)
    }

    const text = await response.text()
    if (!text) {
      return {} as T
    }
    return JSON.parse(text) as T
  }

  async getProfile(): Promise<{ emailAddress: string }> {
    return this.request<{ emailAddress: string }>('GET', '/users/me/profile')
  }

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    if ('template' in input && input.template) {
      throw new Error(
        'Gmail does not support template-based sending; provide text or html instead'
      )
    }

    const from = input.from ?? this.defaultFrom

    const text = 'text' in input ? (input.text as string | undefined) : undefined
    const html = 'html' in input ? (input.html as string | undefined) : undefined

    const raw = toGmailRaw({
      headers: {
        ...input.headers,
        From: from,
        To: toHeader(input.to),
        Cc: toHeader(input.cc),
        Bcc: toHeader(input.bcc),
        'Reply-To': toHeader(input.replyTo),
        Subject: input.subject ?? '',
      },
      text,
      html,
      attachments: input.attachments,
    })

    const result = await this.request<{ id: string }>(
      'POST',
      '/users/me/messages/send',
      { body: { raw } }
    )

    return { messageId: result.id }
  }
}
