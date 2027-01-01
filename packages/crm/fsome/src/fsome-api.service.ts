import {
  BadRequestError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '@pikku/core/errors'
import type { EnrichOutputType, JsonRecord, SearchInputType, SearchOutputType } from './fsome.types.js'

const BASE_URL = 'https://fsome.com/api/v2'
const TIMEOUT_MS = 30_000

const isRow = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Company logos belong to the companies, so they are not passed on. */
const withoutLogo = (row: JsonRecord): JsonRecord =>
  Object.fromEntries(Object.entries(row).filter(([key]) => key !== 'logo_url'))

export class FsomeService {
  constructor(private creds: { apiKey: string }) {}

  async search(
    table: 'contacts' | 'companies' | 'funding_rounds',
    { filters, limit, cursor }: SearchInputType
  ): Promise<SearchOutputType> {
    // Without a filter the search would spend credits on any record.
    if (Object.keys(filters).length === 0) {
      throw new BadRequestError('Give at least one filter')
    }
    const answer = await this.request('POST', `/${table}/search`, { filters, limit, cursor })
    return {
      data: Array.isArray(answer.data) ? answer.data.filter(isRow).map(withoutLogo) : [],
      has_more: answer.has_more === true,
      next_cursor: typeof answer.next_cursor === 'string' ? answer.next_cursor : null,
    }
  }

  async enrich(table: 'contacts' | 'companies', match: Record<string, string | undefined>): Promise<EnrichOutputType> {
    const answer = await this.request('POST', `/${table}/enrich`, { ...match, allow_empty: true })
    const found = answer.found === true
    return { found, record: found ? withoutLogo(answer) : null }
  }

  usage(): Promise<JsonRecord> {
    return this.request('GET', '/usage')
  }

  private async request(method: 'GET' | 'POST', path: string, body?: Record<string, unknown>): Promise<JsonRecord> {
    const response = await fetch(BASE_URL + path, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${this.creds.apiKey}`,
        'X-FSOME-Client': 'pikku',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const parsed: unknown = await response.json().catch(() => null)
    const answer: JsonRecord = isRow(parsed) ? parsed : {}
    if (response.ok) return answer

    const message = String(answer.detail ?? answer.message ?? `FSOME answered ${response.status}`)
    switch (response.status) {
      case 400: throw new BadRequestError(message)
      case 401: throw new UnauthorizedError(message)
      case 403: throw new ForbiddenError(message)
      case 404: throw new NotFoundError(message)
      case 429: throw new TooManyRequestsError(message)
      case 500: throw new InternalServerError(message)
      default: throw new Error(`FSOME API error (${response.status}): ${message}`)
    }
  }
}
